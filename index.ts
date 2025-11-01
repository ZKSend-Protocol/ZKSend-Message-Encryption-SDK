import { ethers } from 'ethers';

export interface ZKProof {
  publicProof: string;
  secretProof: string;
  commitment: string;
}

export interface EncryptedMessage {
  ciphertext: string;
  iv: string;
  tag: string;
  timestamp: number;
  senderPublicKey: string;
}

export interface DecryptedMessage {
  plaintext: string;
  timestamp: number;
  senderPublicKey: string;
  verified: boolean;
}

export class ZKSendSDK {
  private privateKey: string | null = null;
  private publicKey: string | null = null;

  constructor(privateKey?: string) {
    if (privateKey) {
      this.setPrivateKey(privateKey);
    }
  }

  public setPrivateKey(privateKey: string): void {
    this.privateKey = privateKey;
    const wallet = new ethers.Wallet(privateKey);
    this.publicKey = wallet.address;
  }

  public generateKeyPair(): { privateKey: string; publicKey: string } {
    const wallet = ethers.Wallet.createRandom();
    return {
      privateKey: wallet.privateKey,
      publicKey: wallet.address
    };
  }

  public async generateZKProof(): Promise<ZKProof> {
    const secretProof = ethers.hexlify(ethers.randomBytes(32));
    const hash = ethers.keccak256(ethers.toUtf8Bytes(secretProof));
    const publicProof = ethers.keccak256(hash);
    const commitment = ethers.keccak256(
      ethers.solidityPacked(['bytes32', 'bytes32'], [secretProof, publicProof])
    );

    return {
      publicProof,
      secretProof,
      commitment
    };
  }

  public verifyZKProof(secretProof: string, publicProof: string, commitment: string): boolean {
    try {
      const derivedHash = ethers.keccak256(ethers.toUtf8Bytes(secretProof));
      const derivedPublic = ethers.keccak256(derivedHash);

      if (derivedPublic !== publicProof) {
        return false;
      }

      const derivedCommitment = ethers.keccak256(
        ethers.solidityPacked(['bytes32', 'bytes32'], [secretProof, publicProof])
      );

      return derivedCommitment === commitment;
    } catch {
      return false;
    }
  }

  public async encryptMessage(
    message: string,
    recipientPublicKey: string
  ): Promise<EncryptedMessage> {
    if (!this.privateKey) {
      throw new Error('Private key not set. Call setPrivateKey() first.');
    }

    const sharedSecret = this.deriveSharedSecret(recipientPublicKey);
    const key = await this.deriveEncryptionKey(sharedSecret);

    const iv = crypto.getRandomValues(new Uint8Array(12));
    const encoder = new TextEncoder();
    const data = encoder.encode(message);

    const encryptedData = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv },
      key,
      data
    );

    const ciphertext = this.arrayBufferToHex(encryptedData.slice(0, -16));
    const tag = this.arrayBufferToHex(encryptedData.slice(-16));

    return {
      ciphertext,
      iv: this.arrayBufferToHex(iv),
      tag,
      timestamp: Date.now(),
      senderPublicKey: this.publicKey!
    };
  }

  public async decryptMessage(
    encryptedMessage: EncryptedMessage,
    senderPublicKey: string
  ): Promise<DecryptedMessage> {
    if (!this.privateKey) {
      throw new Error('Private key not set. Call setPrivateKey() first.');
    }

    const sharedSecret = this.deriveSharedSecret(senderPublicKey);
    const key = await this.deriveEncryptionKey(sharedSecret);

    const iv = this.hexToArrayBuffer(encryptedMessage.iv);
    const ciphertext = this.hexToArrayBuffer(encryptedMessage.ciphertext);
    const tag = this.hexToArrayBuffer(encryptedMessage.tag);

    const combined = new Uint8Array([...new Uint8Array(ciphertext), ...new Uint8Array(tag)]);

    try {
      const decryptedData = await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv },
        key,
        combined
      );

      const decoder = new TextDecoder();
      const plaintext = decoder.decode(decryptedData);

      return {
        plaintext,
        timestamp: encryptedMessage.timestamp,
        senderPublicKey: encryptedMessage.senderPublicKey,
        verified: true
      };
    } catch {
      throw new Error('Failed to decrypt message. Invalid key or corrupted data.');
    }
  }

  private deriveSharedSecret(otherPublicKey: string): string {
    if (!this.privateKey) {
      throw new Error('Private key not set');
    }

    const wallet = new ethers.Wallet(this.privateKey);
    const sharedPoint = ethers.keccak256(
      ethers.solidityPacked(['address', 'address'], [wallet.address, otherPublicKey])
    );

    return sharedPoint;
  }

  private async deriveEncryptionKey(sharedSecret: string): Promise<CryptoKey> {
    const encoder = new TextEncoder();
    const keyMaterial = await crypto.subtle.importKey(
      'raw',
      encoder.encode(sharedSecret),
      { name: 'PBKDF2' },
      false,
      ['deriveKey']
    );

    return crypto.subtle.deriveKey(
      {
        name: 'PBKDF2',
        salt: encoder.encode('zksend-salt'),
        iterations: 100000,
        hash: 'SHA-256'
      },
      keyMaterial,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt']
    );
  }

  private arrayBufferToHex(buffer: ArrayBuffer): string {
    return Array.from(new Uint8Array(buffer))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('');
  }

  private hexToArrayBuffer(hex: string): ArrayBuffer {
    const bytes = new Uint8Array(hex.length / 2);
    for (let i = 0; i < hex.length; i += 2) {
      bytes[i / 2] = parseInt(hex.substr(i, 2), 16);
    }
    return bytes.buffer;
  }

  public createZKChallenge(publicProof: string): string {
    const timestamp = Date.now().toString();
    return ethers.keccak256(
      ethers.solidityPacked(['bytes32', 'string'], [publicProof, timestamp])
    );
  }

  public respondToChallenge(secretProof: string, challenge: string): string {
    return ethers.keccak256(
      ethers.solidityPacked(['bytes32', 'bytes32'], [secretProof, challenge])
    );
  }
}

export default ZKSendSDK;
