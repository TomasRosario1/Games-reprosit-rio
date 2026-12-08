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

        // Locais canonicos do Novo Mapa Principal 3D (Planta 2D -> 3D · 840m x 860m)
        public static readonly Vector3 SpawnFirstFloor    = new Vector3(-374.8f, SurfaceY.FirstFloorParquet, 61.4f);
        public static readonly Vector3 SpawnStreetHome    = new Vector3(-367.5f, 0.12f, 54.0f);
        public static readonly Vector3 Mission1StartPos   = new Vector3(-367.5f, 0f, 49.0f);
        public static readonly Vector3 MusicBoxPos        = new Vector3(-19.0f,  0f, -55.2f);
        public static readonly Vector3 PensaoAmorPos      = new Vector3(-81.0f,  0f, 20.0f);
        public static readonly Vector3 Mission2StartPos   = new Vector3(72.0f,   0f, -26.0f);
        public static readonly Vector3 ElecuenteDoorPos   = new Vector3(233.0f,  0f, -29.0f);
        public static readonly Vector3 ElecuentePos       = new Vector3(249.8f,  0.65f, -29.0f);
        public static readonly Vector3 TascaCaisPos       = new Vector3(272.0f,  0f, 115.0f);
        public static readonly Vector3 Mission3StartPos   = new Vector3(176.5f,  0f, -186.0f);
        public static readonly Vector3 GaragemPos         = new Vector3(166.0f,  0f, -204.0f);
        public static readonly Vector3 ParqueSulPos       = new Vector3(96.6f,   0f, 134.2f);
        public static readonly Vector3 ParqueOestePos     = new Vector3(-378.0f, 0f, -68.0f);
    }
}
