# ZKSend SDK

A zero-knowledge proof-based message encryption SDK for secure, privacy-preserving communication.

## Features

- **Zero-Knowledge Proofs**: Verify identity without revealing personal information
- **End-to-End Encryption**: AES-GCM 256-bit encryption for all messages
- **EVM Wallet Integration**: Compatible with Ethereum-based key pairs
- **Shared Secret Derivation**: ECDH-based key exchange
- **Challenge-Response Authentication**: Prove ownership without exposing secrets

## Installation

```bash
npm install ethers
```

Then import the SDK:

```typescript
import ZKSendSDK from './SDK';
```

## Quick Start

### 1. Initialize the SDK

```typescript
const sdk = new ZKSendSDK();

// Generate a new key pair
const { privateKey, publicKey } = sdk.generateKeyPair();

// Or use an existing private key
const sdk2 = new ZKSendSDK('0x1234567890abcdef...');
```

### 2. Generate Zero-Knowledge Proof

```typescript
const zkProof = await sdk.generateZKProof();
console.log(zkProof);
// {
//   publicProof: "0x...",
//   secretProof: "0x...",
//   commitment: "0x..."
// }

// Verify the proof
const isValid = sdk.verifyZKProof(
  zkProof.secretProof,
  zkProof.publicProof,
  zkProof.commitment
);
```

### 3. Encrypt a Message

```typescript
// Set your private key
sdk.setPrivateKey(yourPrivateKey);

// Encrypt a message for a recipient
const encryptedMsg = await sdk.encryptMessage(
  "Hello, this is a secret message!",
  recipientPublicKey
);

console.log(encryptedMsg);
// {
//   ciphertext: "...",
//   iv: "...",
//   tag: "...",
//   timestamp: 1234567890,
//   senderPublicKey: "0x..."
// }
```

### 4. Decrypt a Message

```typescript
// Recipient sets their private key
recipientSDK.setPrivateKey(recipientPrivateKey);

// Decrypt the message
const decryptedMsg = await recipientSDK.decryptMessage(
  encryptedMsg,
  senderPublicKey
);

console.log(decryptedMsg);
// {
//   plaintext: "Hello, this is a secret message!",
//   timestamp: 1234567890,
//   senderPublicKey: "0x...",
//   verified: true
// }
```

## API Reference

### Constructor

```typescript
new ZKSendSDK(privateKey?: string)
```

Creates a new SDK instance. Optionally provide a private key.

### Methods

#### `generateKeyPair()`

Generates a new EVM-compatible key pair.

**Returns:** `{ privateKey: string, publicKey: string }`

#### `setPrivateKey(privateKey: string)`

Sets the private key for encryption/decryption operations.

#### `generateZKProof()`

Generates a zero-knowledge proof.

**Returns:** `Promise<ZKProof>`

```typescript
interface ZKProof {
  publicProof: string;
  secretProof: string;
  commitment: string;
}
```

#### `verifyZKProof(secretProof, publicProof, commitment)`

Verifies a zero-knowledge proof.

**Parameters:**
- `secretProof: string` - The secret proof value
- `publicProof: string` - The public proof value
- `commitment: string` - The commitment hash

**Returns:** `boolean`

#### `encryptMessage(message, recipientPublicKey)`

Encrypts a message for a specific recipient.

**Parameters:**
- `message: string` - The plaintext message
- `recipientPublicKey: string` - The recipient's public key

**Returns:** `Promise<EncryptedMessage>`

```typescript
interface EncryptedMessage {
  ciphertext: string;
  iv: string;
  tag: string;
  timestamp: number;
  senderPublicKey: string;
}
```

#### `decryptMessage(encryptedMessage, senderPublicKey)`

Decrypts a message from a sender.

**Parameters:**
- `encryptedMessage: EncryptedMessage` - The encrypted message object
- `senderPublicKey: string` - The sender's public key

**Returns:** `Promise<DecryptedMessage>`

```typescript
interface DecryptedMessage {
  plaintext: string;
  timestamp: number;
  senderPublicKey: string;
  verified: boolean;
}
```

#### `createZKChallenge(publicProof)`

Creates a challenge for zero-knowledge authentication.

**Parameters:**
- `publicProof: string` - The public proof to create a challenge for

**Returns:** `string` - The challenge hash

#### `respondToChallenge(secretProof, challenge)`

Responds to a zero-knowledge challenge.

**Parameters:**
- `secretProof: string` - Your secret proof
- `challenge: string` - The challenge to respond to

**Returns:** `string` - The challenge response

## Advanced Usage

### Challenge-Response Authentication

```typescript
// Server creates a challenge
const challenge = sdk.createZKChallenge(userPublicProof);

// Client responds to the challenge
const response = clientSDK.respondToChallenge(userSecretProof, challenge);

// Server verifies the response matches expected value
const expectedResponse = sdk.respondToChallenge(storedSecretProof, challenge);
const authenticated = response === expectedResponse;
```

### Group Messaging

```typescript
// Sender encrypts message for multiple recipients
const recipients = ['0xRecipient1...', '0xRecipient2...', '0xRecipient3...'];

const encryptedMessages = await Promise.all(
  recipients.map(recipientKey =>
    sdk.encryptMessage("Group message", recipientKey)
  )
);

// Each recipient decrypts with their own key
const decrypted = await recipientSDK.decryptMessage(
  encryptedMessages[0],
  senderPublicKey
);
```

## Security Considerations

1. **Private Key Storage**: Never expose or log private keys. Store them securely using environment variables or secure key management systems.

2. **Key Rotation**: Regularly rotate encryption keys for enhanced security.

3. **Proof Storage**: Store only public proofs on-chain or in databases. Secret proofs should remain with the user.

4. **Message Validation**: Always verify the sender's public key matches the expected value.

5. **Timestamp Checks**: Validate message timestamps to prevent replay attacks.

## Error Handling

```typescript
try {
  const encrypted = await sdk.encryptMessage(message, recipientKey);
} catch (error) {
  if (error.message.includes('Private key not set')) {
    // Handle missing private key
    sdk.setPrivateKey(userPrivateKey);
  }
}

try {
  const decrypted = await sdk.decryptMessage(encrypted, senderKey);
} catch (error) {
  if (error.message.includes('Failed to decrypt')) {
    // Handle decryption failure (wrong key or corrupted data)
    console.error('Message could not be decrypted');
  }
}
```

## Licensee

MIT

## Support

For issues, questions, or contributions, please visit our GitHub repository or contact support@zksend.io
