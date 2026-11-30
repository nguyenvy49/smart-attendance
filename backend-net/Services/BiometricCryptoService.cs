using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Microsoft.Extensions.Configuration;
using SmartAttendance.Application.Interfaces;

namespace SmartAttendance.Services
{
    public class BiometricCryptoService : IBiometricCryptoService
    {
        private readonly byte[] _key;

        public BiometricCryptoService(IConfiguration configuration)
        {
            var keyString = configuration["Security:BiometricEncryptionKey"] ?? "smart_biometric_aes_key_32bytes!";
            var keyBytes = Encoding.UTF8.GetBytes(keyString);
            _key = new byte[32];
            Array.Copy(keyBytes, _key, Math.Min(keyBytes.Length, 32));
        }

        public string EncryptEmbedding(float[] embedding)
        {
            var json = JsonSerializer.Serialize(embedding);
            var plaintextBytes = Encoding.UTF8.GetBytes(json);

            var nonce = new byte[AesGcm.NonceByteSizes.MaxSize];
            RandomNumberGenerator.Fill(nonce);

            var ciphertext = new byte[plaintextBytes.Length];
            var tag = new byte[AesGcm.TagByteSizes.MaxSize];

            using var aesGcm = new AesGcm(_key, AesGcm.TagByteSizes.MaxSize);
            aesGcm.Encrypt(nonce, plaintextBytes, ciphertext, tag);

            var combined = new byte[nonce.Length + tag.Length + ciphertext.Length];
            Buffer.BlockCopy(nonce, 0, combined, 0, nonce.Length);
            Buffer.BlockCopy(tag, 0, combined, nonce.Length, tag.Length);
            Buffer.BlockCopy(ciphertext, 0, combined, nonce.Length + tag.Length, ciphertext.Length);

            return Convert.ToBase64String(combined);
        }

        public float[] DecryptEmbedding(string encryptedPayloadBase64)
        {
            var combined = Convert.FromBase64String(encryptedPayloadBase64);
            var nonceSize = AesGcm.NonceByteSizes.MaxSize;
            var tagSize = AesGcm.TagByteSizes.MaxSize;

            var nonce = new byte[nonceSize];
            var tag = new byte[tagSize];
            var ciphertextSize = combined.Length - nonceSize - tagSize;
            var ciphertext = new byte[ciphertextSize];

            Buffer.BlockCopy(combined, 0, nonce, 0, nonceSize);
            Buffer.BlockCopy(combined, nonceSize, tag, 0, tagSize);
            Buffer.BlockCopy(combined, nonceSize + tagSize, ciphertext, 0, ciphertextSize);

            var decryptedBytes = new byte[ciphertextSize];
            using var aesGcm = new AesGcm(_key, AesGcm.TagByteSizes.MaxSize);
            aesGcm.Decrypt(nonce, ciphertext, tag, decryptedBytes);

            var json = Encoding.UTF8.GetString(decryptedBytes);
            return JsonSerializer.Deserialize<float[]>(json) ?? Array.Empty<float>();
        }
    }
}
