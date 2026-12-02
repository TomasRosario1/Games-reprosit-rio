using System.Collections.Generic;
using UnityEngine;

namespace AlbumExperimental.NPC
{
    public enum UrbanGroup
    {
        Beto,
        Alternativo,
        Chunga,
        Emo,
        Normal,
        Indie
    }

    /// <summary>
    /// Banco PT-PT dos 6 grupos urbanos de Lisboa — espelha web/shared/frases_feitas.js.
    /// </summary>
    public static class UrbanDialogueBank
    {
        private static readonly Dictionary<UrbanGroup, string[]> AmbientLines = new Dictionary<UrbanGroup, string[]>
        {
            [UrbanGroup.Beto] = new[]
            {
                "Pa, isto na Pink Street hoje esta mesmo super cheio, que confusao.",
                "Epa, atencao ao meu casaco! Isto custou os olhos da cara.",
                "Vamos mas e beber um gin ali a Pensao Amor antes que feche.",
                "A serio que vai haver concerto na Elecuente? Tenho de avisar o pessoal."
            },
            [UrbanGroup.Alternativo] = new[]
            {
                "Esse som experimental esta brutal, finalmente algo fora da caixa em Lisboa.",
                "Curto bue o ambiente aqui debaixo dos guarda-chuvas a noite.",
                "A Elecuente quando mete grave forte sente-se ate na calcada.",
                "Se o album sair em vinil, guarda logo uma copia para mim."
            },
            [UrbanGroup.Chunga] = new[]
            {
                "Entao mano, tudo fino? Hoje a noite na Pink Street vai partir tudo!",
                "Eh pa, ve la por onde andas, nao metas a pata na poca!",
                "Mete esse som a bater bem alto no Music Box, pa!",
                "Grande estilo, tropa! Vai la mostrar quem manda na pista."
            },
            [UrbanGroup.Emo] = new[]
            {
                "A noite em Lisboa tem sempre um peso estranho... mas gosto deste silencio entre os bares.",
                "Odio Puro no Meu Peito... esse nome bate mesmo forte.",
                "As vezes ficar so a olhar para as luzes do Tejo diz mais do que mil palavras.",
                "A musica ao vivo e a unica coisa que ainda faz sentido esta noite."
            },
            [UrbanGroup.Normal] = new[]
            {
                "Olha-me este, hoje vai partir a loica toda aqui na Pink Street!",
                "Devagar se vai ao longe, nao precisas de correr pela calcada.",
                "Nao ha fumo sem fogo, algo grande se passa na Elecuente hoje.",
                "Custou os olhos da cara este cafe na esplanada do Cais."
            },
            [UrbanGroup.Indie] = new[]
            {
                "Ouvi uns acordes de piano a sair daquele 1.o Direito — eram voces?",
                "Este beat tem uma textura lo-fi incrivel, parece gravado em fita.",
                "A Pink Street as duas da manha tem a melhor acustica de rua de Lisboa.",
                "Voces vao gravar o videoclip na garagem? Isso vai ficar cinematografico!"
            }
        };

        private static readonly Dictionary<UrbanGroup, string[]> CombatLines = new Dictionary<UrbanGroup, string[]>
        {
            [UrbanGroup.Beto] = new[] { "Eh pa, mas estas maluco?! Vou ja chamar a policia!", "Que falta de nivel! Afasta-te de mim!" },
            [UrbanGroup.Alternativo] = new[] { "Calma ai, mano! Zero violencia, isto aqui e pela musica.", "Eh, tem la calma — respira fundo!" },
            [UrbanGroup.Chunga] = new[] { "Estas a comprar guerra ou que?! Chega ca entao!", "Cao que ladra nao morde, queres experimentar?!" },
            [UrbanGroup.Emo] = new[] { "Deixa-me em paz... ja chega por hoje.", "Esquece la isso, vou mas e embora daqui." },
            [UrbanGroup.Normal] = new[] { "Eh pa! Meteste a pata na poca!", "Foge que isto vai aquecer!" },
            [UrbanGroup.Indie] = new[] { "Ei! Cuidado com os meus auscultadores, pa!", "Calma, meu! Guarda essa energia para o palco!" }
        };

        public static string GetAmbient(UrbanGroup group)
        {
            string[] arr = AmbientLines[group];
            return arr[Random.Range(0, arr.Length)];
        }

        public static string GetCombat(UrbanGroup group)
        {
            string[] arr = CombatLines[group];
            return arr[Random.Range(0, arr.Length)];
        }

        public static float GetGroupSpeedMultiplier(UrbanGroup group)
        {
            switch (group)
            {
                case UrbanGroup.Chunga: return 1.12f;
                case UrbanGroup.Beto: return 1.04f;
                case UrbanGroup.Alternativo: return 0.96f;
                case UrbanGroup.Indie: return 0.94f;
                case UrbanGroup.Emo: return 0.86f;
                default: return 1.00f;
            }
        }
    }
}
