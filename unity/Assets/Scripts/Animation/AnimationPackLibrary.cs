using System;
using System.Collections.Generic;
using UnityEngine;

namespace AlbumExperimental.Animation
{
    public enum PartyDanceStyle
    {
        ShyDancing = 0,       // 90% -> "dance: Shy Dancing 1" (MocapDancer)
        McNaturalDance = 1,   //  9% -> "MC Sample - Believable 3D Animations" (Mocap Central)
        HumanDanceRare = 2    //  1% -> "Human Dance Animations FREE" (Kevin Iglesias)
    }

    /// <summary>
    /// Biblioteca central de animacoes da Edicao Unity mapeada diretamente para os 4 packs da Asset Store:
    ///  1. "Human Basic Motions FREE" (Kevin Iglesias) -> Locomocao base de Nero e de todos os NPCs
    ///  2. "dance: Shy Dancing 1" (MocapDancer)        -> 90% dos NPCs em festa (Elecuente / Pink Street)
    ///  3. "MC Sample - Believable 3D Animations"      -> Piano, comportamento natural, andar natural e 9% danca de festa
    ///  4. "Human Dance Animations FREE"               -> 1% dos NPCs em festa (dancarino raro de destaque)
    ///
    /// Gerada/atualizada automaticamente pelo menu:
    ///   Album Experimental -> 3. Auto-Detetar & Ligar os 4 Packs de Animacao
    /// </summary>
    [CreateAssetMenu(
        fileName = "AlbumExperimentalAnimationLibrary",
        menuName = "Álbum Experimental/Animation Pack Library")]
    public class AnimationPackLibrary : ScriptableObject
    {
        public const string ResourcesLoadPath = "AlbumExperimentalAnimationLibrary";

        [Header("Pesos Oficiais de Danca em Festa (Total = 100%)")]
        [Range(0f, 1f)] public float shyDancingWeight = 0.90f;      // 90% -> Shy Dancing 1
        [Range(0f, 1f)] public float mcNaturalDanceWeight = 0.09f;  //  9% -> MC Sample (danca natural)
        [Range(0f, 1f)] public float humanDanceRareWeight = 0.01f;  //  1% -> Human Dance Animations

        [Header("1. Human Basic Motions FREE — Locomocao Base (Personagens + NPCs)")]
        public List<AnimationClip> basicIdleClips = new List<AnimationClip>();
        public List<AnimationClip> basicWalkClips = new List<AnimationClip>();
        public List<AnimationClip> basicRunClips = new List<AnimationClip>();
        public List<AnimationClip> basicSprintClips = new List<AnimationClip>();
        public List<AnimationClip> basicJumpClips = new List<AnimationClip>();
        public List<AnimationClip> basicTurnClips = new List<AnimationClip>();
        public List<AnimationClip> basicSitClips = new List<AnimationClip>();

        [Header("2. dance: Shy Dancing 1 (132bpm) — 90% dos NPCs na Festa")]
        public List<AnimationClip> shyDancingClips = new List<AnimationClip>();

        [Header("3. MC Sample - Believable 3D Animations — Seletivo (Piano, Comportamento, Andar, 9% Danca)")]
        public List<AnimationClip> mcPianoClips = new List<AnimationClip>();
        public List<AnimationClip> mcBehaviorClips = new List<AnimationClip>();
        public List<AnimationClip> mcNaturalWalkClips = new List<AnimationClip>();
        public List<AnimationClip> mcNaturalDanceClips = new List<AnimationClip>();

        [Header("4. Human Dance Animations FREE — 1% dos NPCs na Festa")]
        public List<AnimationClip> humanDanceRareClips = new List<AnimationClip>();

        [Header("Controladores Humanoid Base (Gerados pelo Auto-Binder)")]
        public RuntimeAnimatorController neroBaseController;
        public RuntimeAnimatorController npcBaseController;

        private static AnimationPackLibrary _cached;

        public static AnimationPackLibrary LoadDefault()
        {
            if (_cached == null)
            {
                _cached = Resources.Load<AnimationPackLibrary>(ResourcesLoadPath);
            }
            return _cached;
        }

        /// <summary>
        /// Sorteia o estilo de danca de festa respeitando a distribuicao oficial:
        /// 90% Shy Dancing 1 | 9% MC Sample (natural) | 1% Human Dance Animations.
        /// </summary>
        public PartyDanceStyle RollPartyDanceStyle(float? roll01 = null)
        {
            float r = roll01.HasValue ? Mathf.Clamp01(roll01.Value) : UnityEngine.Random.value;
            float total = Mathf.Max(0.0001f, humanDanceRareWeight + mcNaturalDanceWeight + shyDancingWeight);
            float pHuman = humanDanceRareWeight / total;
            float pMc = mcNaturalDanceWeight / total;

            if (r < pHuman) return PartyDanceStyle.HumanDanceRare;
            if (r < pHuman + pMc) return PartyDanceStyle.McNaturalDance;
            return PartyDanceStyle.ShyDancing;
        }

        public AnimationClip PickPartyDanceClip(out PartyDanceStyle chosenStyle, float? roll01 = null)
        {
            chosenStyle = RollPartyDanceStyle(roll01);
            AnimationClip clip = PickFromStyle(chosenStyle);
            if (clip != null) return clip;

            // Fallback seguro caso um dos packs ainda nao tenha sido importado no Package Manager
            if (shyDancingClips.Count > 0) { chosenStyle = PartyDanceStyle.ShyDancing; return PickRandom(shyDancingClips); }
            if (mcNaturalDanceClips.Count > 0) { chosenStyle = PartyDanceStyle.McNaturalDance; return PickRandom(mcNaturalDanceClips); }
            if (humanDanceRareClips.Count > 0) { chosenStyle = PartyDanceStyle.HumanDanceRare; return PickRandom(humanDanceRareClips); }
            return PickBasicIdle();
        }

        public AnimationClip PickFromStyle(PartyDanceStyle style)
        {
            switch (style)
            {
                case PartyDanceStyle.ShyDancing: return PickRandom(shyDancingClips);
                case PartyDanceStyle.McNaturalDance: return PickRandom(mcNaturalDanceClips);
                case PartyDanceStyle.HumanDanceRare: return PickRandom(humanDanceRareClips);
                default: return PickRandom(shyDancingClips);
            }
        }

        public AnimationClip PickBasicIdle() => PickRandom(basicIdleClips);
        public AnimationClip PickBasicRun() => PickRandom(basicRunClips) ?? PickRandom(basicWalkClips);
        public AnimationClip PickBasicSprint() => PickRandom(basicSprintClips) ?? PickBasicRun();
        public AnimationClip PickBasicJump() => PickRandom(basicJumpClips);
        public AnimationClip PickPianoClip() => PickRandom(mcPianoClips) ?? PickRandom(basicSitClips) ?? PickBasicIdle();
        public AnimationClip PickBehaviorClip() => PickRandom(mcBehaviorClips) ?? PickBasicIdle();

        /// <summary>
        /// Mistura o andar base do "Human Basic Motions FREE" com o andar natural do "MC Sample".
        /// </summary>
        public AnimationClip PickStreetWalk(float mcNaturalChance = 0.35f)
        {
            if (mcNaturalWalkClips.Count > 0 && (basicWalkClips.Count == 0 || UnityEngine.Random.value < mcNaturalChance))
            {
                return PickRandom(mcNaturalWalkClips);
            }
            return PickRandom(basicWalkClips) ?? PickRandom(mcNaturalWalkClips);
        }

        /// <summary>
        /// Cria um AnimatorOverrideController por NPC para aplicar o clipe sorteado
        /// (90% Shy Dancing 1 / 9% MC Sample / 1% Human Dance + locomocao Basic Motions / MC Sample)
        /// sem duplicar controladores de animacao no projeto.
        /// </summary>
        public PartyDanceStyle BindNpcAnimator(Animator animator, bool isPartyDancer, bool preferNaturalMcWalk = false)
        {
            PartyDanceStyle style = PartyDanceStyle.ShyDancing;
            if (animator == null) return style;

            if (animator.runtimeAnimatorController == null && npcBaseController != null)
            {
                animator.runtimeAnimatorController = npcBaseController;
            }
            if (animator.runtimeAnimatorController == null) return style;

            AnimatorOverrideController aoc = new AnimatorOverrideController(animator.runtimeAnimatorController);
            var overrides = new List<KeyValuePair<AnimationClip, AnimationClip>>(aoc.overridesCount);
            aoc.GetOverrides(overrides);

            AnimationClip idleClip = PickBasicIdle();
            AnimationClip walkClip = PickStreetWalk(preferNaturalMcWalk ? 0.55f : 0.30f);
            AnimationClip runClip = PickBasicRun();
            AnimationClip behaviorClip = PickBehaviorClip();
            AnimationClip danceClip = isPartyDancer ? PickPartyDanceClip(out style) : PickFromStyle(PartyDanceStyle.ShyDancing);

            for (int i = 0; i < overrides.Count; i++)
            {
                AnimationClip orig = overrides[i].Key;
                if (orig == null) continue;
                string keyName = orig.name.ToLowerInvariant();
                AnimationClip replacement = null;

                if (keyName.Contains("dance") || keyName.Contains("shy"))
                    replacement = danceClip;
                else if (keyName.Contains("talk") || keyName.Contains("behavior") || keyName.Contains("convo"))
                    replacement = behaviorClip;
                else if (keyName.Contains("run") || keyName.Contains("sprint"))
                    replacement = runClip;
                else if (keyName.Contains("walk"))
                    replacement = walkClip;
                else if (keyName.Contains("idle"))
                    replacement = idleClip;

                if (replacement != null)
                {
                    overrides[i] = new KeyValuePair<AnimationClip, AnimationClip>(orig, replacement);
                }
            }

            aoc.ApplyOverrides(overrides);
            animator.runtimeAnimatorController = aoc;
            return style;
        }

        /// <summary>
        /// Liga o controlador de Nero Dancho (Human Basic Motions FREE + Piano do MC Sample).
        /// </summary>
        public void BindNeroAnimator(Animator animator)
        {
            if (animator == null) return;
            if (animator.runtimeAnimatorController == null && neroBaseController != null)
            {
                animator.runtimeAnimatorController = neroBaseController;
            }
            if (animator.runtimeAnimatorController == null) return;

            AnimatorOverrideController aoc = new AnimatorOverrideController(animator.runtimeAnimatorController);
            var overrides = new List<KeyValuePair<AnimationClip, AnimationClip>>(aoc.overridesCount);
            aoc.GetOverrides(overrides);

            AnimationClip idleClip = PickBasicIdle();
            AnimationClip walkClip = PickRandom(basicWalkClips) ?? PickRandom(mcNaturalWalkClips);
            AnimationClip runClip = PickBasicRun();
            AnimationClip sprintClip = PickBasicSprint();
            AnimationClip jumpClip = PickBasicJump();
            AnimationClip pianoClip = PickPianoClip();
            AnimationClip behaviorClip = PickBehaviorClip();

            for (int i = 0; i < overrides.Count; i++)
            {
                AnimationClip orig = overrides[i].Key;
                if (orig == null) continue;
                string keyName = orig.name.ToLowerInvariant();
                AnimationClip replacement = null;

                if (keyName.Contains("piano")) replacement = pianoClip;
                else if (keyName.Contains("sprint")) replacement = sprintClip;
                else if (keyName.Contains("run")) replacement = runClip;
                else if (keyName.Contains("walk")) replacement = walkClip;
                else if (keyName.Contains("jump")) replacement = jumpClip;
                else if (keyName.Contains("talk") || keyName.Contains("behavior")) replacement = behaviorClip;
                else if (keyName.Contains("idle")) replacement = idleClip;

                if (replacement != null)
                {
                    overrides[i] = new KeyValuePair<AnimationClip, AnimationClip>(orig, replacement);
                }
            }

            aoc.ApplyOverrides(overrides);
            animator.runtimeAnimatorController = aoc;
        }

        private static AnimationClip PickRandom(List<AnimationClip> list)
        {
            if (list == null || list.Count == 0) return null;
            return list[UnityEngine.Random.Range(0, list.Count)];
        }
    }
}
