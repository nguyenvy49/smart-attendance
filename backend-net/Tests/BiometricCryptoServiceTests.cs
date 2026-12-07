using System.Security.Cryptography;
using Microsoft.Extensions.Configuration;
using SmartAttendance.Services;
using Xunit;

namespace SmartAttendance.Tests
{
    public class BiometricCryptoServiceTests
    {
        private readonly BiometricCryptoService _crypto;

        public BiometricCryptoServiceTests()
        {
            var config = new ConfigurationBuilder()
                .AddInMemoryCollection(new Dictionary<string, string?>
                {
                    ["Biometric:EncryptionKey"] = "unit-test-aes-256-gcm-key-smart-attendance-2026"
                })
                .Build();
            _crypto = new BiometricCryptoService(config);
        }

        [Fact]
        public void EncryptAndDecrypt_512DimVector_RoundTripsExactly()
        {
            var original = new float[512];
            for (int i = 0; i < 512; i++)
            {
                original[i] = (i - 256) / 512.0f;
            }

            var encrypted = _crypto.EncryptEmbedding(original);
            var decrypted = _crypto.DecryptEmbedding(encrypted);

            Assert.Equal(512, decrypted.Length);
            for (int i = 0; i < 512; i++)
            {
                Assert.Equal(original[i], decrypted[i]);
            }
        }

        [Fact]
        public void Encrypt_SameVectorTwice_ProducesDifferentCiphertextsDueToRandomNonce()
        {
            var vector = new float[] { 0.1f, -0.2f, 0.3f, 0.4f };

            var cipher1 = _crypto.EncryptEmbedding(vector);
            var cipher2 = _crypto.EncryptEmbedding(vector);

            Assert.NotEqual(cipher1, cipher2);
        }

        [Fact]
        public void Decrypt_TamperedCiphertext_ThrowsCryptographicException()
        {
            var vector = new float[] { 0.5f, 0.25f, -0.75f, 0.1f };
            var encrypted = _crypto.EncryptEmbedding(vector);
            var bytes = Convert.FromBase64String(encrypted);
            bytes[^1] ^= 0xFF; // flip last byte of ciphertext/tag
            var tampered = Convert.ToBase64String(bytes);

            Assert.ThrowsAny<CryptographicException>(() => _crypto.DecryptEmbedding(tampered));
        }
    }
}
