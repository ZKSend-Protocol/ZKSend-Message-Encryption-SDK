# ZKSend SDK Encryption Flow

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                         ZKSend SDK                              │
│                                                                 │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐         │
│  │   Identity   │  │  Encryption  │  │     ZK       │         │
│  │  Management  │  │    Engine    │  │    Proofs    │         │
│  └──────────────┘  └──────────────┘  └──────────────┘         │
│         │                  │                  │                │
│         └──────────────────┴──────────────────┘                │
│                           │                                    │
└───────────────────────────┼────────────────────────────────────┘
                            │
                ┌───────────┴───────────┐
                │                       │
         ┌──────▼──────┐        ┌──────▼──────┐
         │   Sender    │        │  Recipient  │
         └─────────────┘        └─────────────┘
```

## 1. User Registration & Identity Setup

```
┌──────────┐
│  User A  │
└────┬─────┘
     │
     │ 1. Generate Key Pair
     ▼
┌─────────────────────────┐
│  sdk.generateKeyPair()  │
└────┬────────────────────┘
     │
     ▼
┌─────────────────────────┐
│  Private Key (Secret)   │
│  Public Key (Address)   │
└────┬────────────────────┘
     │
     │ 2. Generate ZK Proof
     ▼
┌─────────────────────────┐
│  sdk.generateZKProof()  │
└────┬────────────────────┘
     │
     ▼
┌─────────────────────────┐
│  • publicProof          │
│  • secretProof (kept)   │
│  • commitment           │
└────┬────────────────────┘
     │
     │ 3. Store Public Data
     ▼
┌─────────────────────────┐
│  Database/Blockchain    │
│  • Public Key           │
│  • Public Proof         │
│  • Commitment           │
└─────────────────────────┘
```

## 2. Message Encryption Flow

```
┌──────────┐                                      ┌──────────┐
│  Sender  │                                      │Recipient │
└────┬─────┘                                      └────┬─────┘
     │                                                 │
     │ 1. Set Private Key                              │
     ▼                                                 │
┌─────────────────────────┐                           │
│ sdk.setPrivateKey()     │                           │
└────┬────────────────────┘                           │
     │                                                 │
     │ 2. Prepare Message                              │
     ▼                                                 │
┌─────────────────────────┐                           │
│ "Hello, World!"         │                           │
│ + Recipient Public Key  │                           │
└────┬────────────────────┘                           │
     │                                                 │
     │ 3. Encrypt                                      │
     ▼                                                 │
┌─────────────────────────────────────────┐           │
│  sdk.encryptMessage()                   │           │
│                                         │           │
│  a. Derive Shared Secret (ECDH)         │           │
│     ├─ Sender Private Key               │           │
│     └─ Recipient Public Key             │           │
│                                         │           │
│  b. Generate Encryption Key             │           │
│     └─ PBKDF2(sharedSecret, salt)       │           │
│                                         │           │
│  c. Generate Random IV                  │           │
│                                         │           │
│  d. AES-GCM Encrypt                     │           │
│     ├─ Plaintext                        │           │
│     ├─ Key                              │           │
│     └─ IV                               │           │
│                                         │           │
│  e. Generate Authentication Tag         │           │
└────┬────────────────────────────────────┘           │
     │                                                 │
     │ 4. Create Message Package                       │
     ▼                                                 │
┌─────────────────────────┐                           │
│ EncryptedMessage {      │                           │
│   ciphertext: "0x..."   │                           │
│   iv: "0x..."           │                           │
│   tag: "0x..."          │                           │
│   timestamp: 12345      │                           │
│   senderPublicKey       │                           │
│ }                       │                           │
└────┬────────────────────┘                           │
     │                                                 │
     │ 5. Send to Recipient                            │
     ├────────────────────────────────────────────────►│
     │                                                 │
```

## 3. Message Decryption Flow

```
                                               ┌──────────┐
                                               │Recipient │
                                               └────┬─────┘
                                                    │
                                                    │ 1. Receive Message
                                                    ▼
                                          ┌─────────────────────────┐
                                          │  EncryptedMessage       │
                                          │  + Sender Public Key    │
                                          └────┬────────────────────┘
                                               │
                                               │ 2. Set Private Key
                                               ▼
                                          ┌─────────────────────────┐
                                          │ sdk.setPrivateKey()     │
                                          └────┬────────────────────┘
                                               │
                                               │ 3. Decrypt
                                               ▼
                           ┌──────────────────────────────────────────────┐
                           │  sdk.decryptMessage()                        │
                           │                                              │
                           │  a. Derive Shared Secret (ECDH)              │
                           │     ├─ Recipient Private Key                 │
                           │     └─ Sender Public Key                     │
                           │                                              │
                           │  b. Generate Encryption Key                  │
                           │     └─ PBKDF2(sharedSecret, salt)            │
                           │                                              │
                           │  c. Extract IV from message                  │
                           │                                              │
                           │  d. AES-GCM Decrypt                          │
                           │     ├─ Ciphertext                            │
                           │     ├─ Key                                   │
                           │     ├─ IV                                    │
                           │     └─ Authentication Tag (verify)           │
                           │                                              │
                           │  e. Verify Authentication Tag                │
                           └────┬─────────────────────────────────────────┘
                                │
                                │ 4. Return Decrypted Data
                                ▼
                           ┌─────────────────────────┐
                           │ DecryptedMessage {      │
                           │   plaintext: "Hello!"   │
                           │   timestamp: 12345      │
                           │   senderPublicKey       │
                           │   verified: true        │
                           │ }                       │
                           └─────────────────────────┘
```

## 4. Zero-Knowledge Authentication Flow

```
┌──────────┐                                      ┌──────────┐
│  Client  │                                      │  Server  │
└────┬─────┘                                      └────┬─────┘
     │                                                 │
     │ 1. Request Authentication                       │
     ├────────────────────────────────────────────────►│
     │    (Send Public Proof)                          │
     │                                                 │
     │                                                 │ 2. Create Challenge
     │                                                 ▼
     │                                    ┌─────────────────────────┐
     │                                    │ sdk.createZKChallenge() │
     │                                    │  • publicProof          │
     │                                    │  • timestamp            │
     │                                    └────┬────────────────────┘
     │                                         │
     │ 3. Receive Challenge                    │
     │◄────────────────────────────────────────┤
     │                                         │
     │                                         │
     │ 4. Respond to Challenge                 │
     ▼                                         │
┌─────────────────────────┐                   │
│ sdk.respondToChallenge()│                   │
│  • secretProof (local)  │                   │
│  • challenge            │                   │
└────┬────────────────────┘                   │
     │                                         │
     │ 5. Send Response                        │
     ├────────────────────────────────────────►│
     │                                         │
     │                                         │ 6. Verify Response
     │                                         ▼
     │                              ┌─────────────────────────────┐
     │                              │ Compare with Expected       │
     │                              │ sdk.respondToChallenge()    │
     │                              │  • stored secretProof       │
     │                              │  • same challenge           │
     │                              └────┬────────────────────────┘
     │                                   │
     │ 7. Authentication Result          │
     │◄──────────────────────────────────┤
     │    (Success/Failure)              │
     │                                   │
```

## 5. Security Layers

```
┌────────────────────────────────────────────────────────────┐
│                     Application Layer                      │
│  • User Interface                                          │
│  • Business Logic                                          │
└────────────────┬───────────────────────────────────────────┘
                 │
┌────────────────▼───────────────────────────────────────────┐
│                      SDK Layer                             │
│  ┌──────────────────────────────────────────────────┐     │
│  │ Identity Management                              │     │
│  │  • Key Generation (ethers.Wallet)                │     │
│  │  • Public/Private Key Pairs                      │     │
│  └──────────────────────────────────────────────────┘     │
│                                                            │
│  ┌──────────────────────────────────────────────────┐     │
│  │ Zero-Knowledge Proofs                            │     │
│  │  • Secret Proof (SHA3-256)                       │     │
│  │  • Public Proof (Double Hash)                    │     │
│  │  • Commitment (Cryptographic Binding)            │     │
│  └──────────────────────────────────────────────────┘     │
│                                                            │
│  ┌──────────────────────────────────────────────────┐     │
│  │ Message Encryption                               │     │
│  │  • ECDH Key Exchange                             │     │
│  │  • PBKDF2 Key Derivation (100,000 iterations)    │     │
│  │  • AES-GCM-256 Encryption                        │     │
│  │  • Authentication Tags                           │     │
│  └──────────────────────────────────────────────────┘     │
└────────────────┬───────────────────────────────────────────┘
                 │
┌────────────────▼───────────────────────────────────────────┐
│                   Cryptographic Layer                      │
│  • Web Crypto API (crypto.subtle)                          │
│  • ethers.js (Ethereum cryptography)                       │
│  • SHA3-256 Hashing (Keccak256)                            │
└────────────────────────────────────────────────────────────┘
```

## 6. Key Security Properties

### End-to-End Encryption
```
Sender Private Key → Shared Secret ← Recipient Private Key
                          ↓
                   Encryption Key
                          ↓
                  AES-GCM-256 Cipher
                          ↓
                   Encrypted Message
```

### Zero-Knowledge Proof Verification
```
User Has: secretProof (never shared)
Public:   publicProof, commitment

Verification:
  1. Hash(secretProof) → intermediate
  2. Hash(intermediate) → publicProof'
  3. publicProof' === publicProof ✓
  4. Hash(secretProof + publicProof) → commitment'
  5. commitment' === commitment ✓

Result: Identity verified without revealing secretProof
```

### Forward Secrecy
- Each message uses a unique IV (initialization vector)
- Compromise of one message doesn't affect others
- Keys derived from shared secret + salt

### Message Integrity
- AES-GCM provides authenticated encryption
- Authentication tag prevents tampering
- Timestamp prevents replay attacks

## 7. Data Flow Summary

```
User A                         Network                      User B
  │                              │                            │
  │ Generate Keys                │                            │
  ├──────────────────────────────┤                            │
  │                              │                            │
  │ Generate ZK Proof            │                            │
  │ (publicProof, secretProof)   │                            │
  │                              │                            │
  │ Publish publicProof          │                            │
  ├─────────────────────────────►│                            │
  │                              │                            │
  │ Encrypt Message              │                            │
  │ (with User B public key)     │                            │
  │                              │                            │
  │ Send Encrypted Message       │                            │
  ├─────────────────────────────►│───────────────────────────►│
  │                              │                            │
  │                              │         Decrypt Message    │
  │                              │    (with User B private key)
  │                              │                            │
  │◄──────────────────────────────────────Read Confirmation──┤
  │                              │                            │
```

## 8. Error Handling Flow

```
┌─────────────────┐
│ Operation Start │
└────────┬────────┘
         │
         ▼
   ┌─────────────┐
   │ Validation  │
   │  • Keys Set?│
   │  • Valid?   │
   └──┬───────┬──┘
      │       │
   [FAIL]  [PASS]
      │       │
      ▼       ▼
   ┌────┐  ┌──────────────┐
   │Error│  │Execute       │
   │Throw│  │Operation     │
   └────┘  └──┬────────┬──┘
              │        │
           [FAIL]   [PASS]
              │        │
              ▼        ▼
           ┌────┐  ┌─────────┐
           │Error│  │Success  │
           │Throw│  │Return   │
           └────┘  └─────────┘
```

## Cryptographic Standards Used

- **Key Generation**: secp256k1 (Ethereum standard)
- **Hashing**: Keccak256 (SHA3-256)
- **Encryption**: AES-GCM-256
- **Key Derivation**: PBKDF2 (100,000 iterations)
- **Key Exchange**: ECDH (Elliptic Curve Diffie-Hellman)

## Security Guarantees

✅ **Confidentiality**: Messages encrypted with AES-256
✅ **Integrity**: Authentication tags prevent tampering
✅ **Authenticity**: Sender verification via public keys
✅ **Non-repudiation**: Cryptographic signatures
✅ **Forward Secrecy**: Unique IV per message
✅ **Zero-Knowledge**: Identity proof without data exposure
✅ **Replay Protection**: Timestamp validation
