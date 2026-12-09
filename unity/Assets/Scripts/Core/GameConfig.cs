using UnityEngine;

namespace AlbumExperimental.Core
{
    /// <summary>
    /// Configuracao central da Edicao Unity — espelha 1-a-1 as regras da Edicao Web (web/).
    /// Identidade propria: 100% Pink Street / Cais do Sodre, Lisboa.
    /// </summary>
    public static class GameConfig
    {
        public const string GameTitle = "Album Experimental";
        public const string BandName = "Odio Puro no Meu Peito";
        // Estetica visual oficial: jogo 3D urbano classico de baixa resolucao / inicio dos anos 2000 (genero GTA III)
        public const string VisualDirection = "Classico 3D Urbano de Baixa Resolucao (Inicio dos Anos 2000)";
        public const float StencilPostHoldSeconds = 3.0f;
        public const bool StencilCardSymmetricalCentered = true;
        public const float StencilCardMinVerticalPaddingPx = 42f;

        // Regra obrigatoria anti-sobreposicao de superficies (Zero Z-Fighting)
        public static class SurfaceY
        {
            public const float WaterLevel = -2.20f;
            public const float GroundBase = 0.00f;
            public const float BuildingBase = 0.02f;
            public const float RoadMain = 0.04f;
            public const float PinkPaving = 0.065f;
            public const float RoadMarkings = 0.085f;
            public const float SidewalkTop = 0.14f;
            public const float FirstFloorRcTop = 3.96f;
            public const float FirstFloorParquet = 4.20f;
            public const float FirstFloorRug = 4.225f;
            public const float FirstFloorCeiling = 8.00f;
        }

        // Regra estrita de escuridao em interiores sem fontes luminosas acesas
        public const float IndoorAmbientIntensity = 0.03f;
        public const float OutdoorAmbientIntensity = 0.25f;

        // Locais canonicos Road-First (11m estradas = 5 carros, 6.6m pedonais = 3 carros + 2.80m piais · 55 estruturas · Parque Sul 30x10)
        public static readonly Vector3 SpawnFirstFloor    = new Vector3(-379.42f, SurfaceY.FirstFloorParquet, 56.4f);
        public static readonly Vector3 SpawnStreetHome    = new Vector3(-374.8f,  SurfaceY.SidewalkTop, 48.0f);
        public static readonly Vector3 Mission1StartPos   = new Vector3(-374.8f,  SurfaceY.SidewalkTop, 44.0f);
        public static readonly Vector3 MusicBoxPos        = new Vector3(-19.0f,   0.20f, -15.7f);
        public static readonly Vector3 PensaoAmorPos      = new Vector3(-80.0f,   0f, 33.0f);
        public static readonly Vector3 Mission2StartPos   = new Vector3(80.0f,    0.05f, 0.0f);
        public static readonly Vector3 ElecuenteDoorPos   = new Vector3(210.32f,  0f, 1.14f);
        public static readonly Vector3 ElecuentePos       = new Vector3(232.77f,  0.65f, -13.86f);
        public static readonly Vector3 TascaCaisPos       = new Vector3(234.6f,   0f, 118.0f);
        public static readonly Vector3 Mission3StartPos   = new Vector3(167.8f,   0.14f, -158.7f);
        public static readonly Vector3 GaragemPos         = new Vector3(149.6f,   0.16f, -154.8f);
        public static readonly Vector3 ParqueSulPos       = new Vector3(83.4f,    0f, 111.2f);
        public static readonly Vector3 ParqueOestePos     = new Vector3(-390.0f,  0f, -27.8f);

        // Letras de missao 100% unicas (nunca repetem P de Parque nem N de Norte!)
        public const string Mission1StartLetter  = "A";
        public const string Mission1TargetLetter = "M";
        public const string Mission2StartLetter  = "C";
        public const string Mission2TargetLetter = "E";
        public const string Mission3StartLetter  = "R";
        public const string Mission3TargetLetter = "G";
    }
}
