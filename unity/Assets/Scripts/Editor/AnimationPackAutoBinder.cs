#if UNITY_EDITOR
using System;
using System.Collections.Generic;
using System.IO;
using UnityEditor;
using UnityEditor.Animations;
using UnityEngine;
using AlbumExperimental.Animation;

namespace AlbumExperimental.EditorTools
{
    /// <summary>
    /// Auto-deteta e liga os 4 packs da Unity Asset Store (My Assets) diretamente ao jogo:
    ///   1. Human Basic Motions FREE (Kevin Iglesias) -> movimentos base de personagens e NPCs
    ///   2. dance: Shy Dancing 1 (MocapDancer)        -> 90% dos NPCs na festa
    ///   3. MC Sample - Believable 3D Animations      -> piano, comportamento, andar natural e 9% danca
    ///   4. Human Dance Animations FREE               -> 1% dos NPCs na festa
    /// </summary>
    public static class AnimationPackAutoBinder
    {
        private const string LibraryAssetPath = "Assets/Resources/AlbumExperimentalAnimationLibrary.asset";
        private const string ControllersDir = "Assets/Animations/Controllers";
        private const string NeroControllerPath = ControllersDir + "/Nero_Humanoid.controller";
        private const string NpcControllerPath = ControllersDir + "/UrbanNPC_Humanoid.controller";

        [MenuItem("Álbum Experimental/3. Auto-Detetar & Ligar os 4 Packs de Animação")]
        public static void AutoDetectAndBindPacks()
        {
            Directory.CreateDirectory(Path.Combine(Application.dataPath, "Resources"));
            Directory.CreateDirectory(Path.Combine(Application.dataPath, "Animations/Controllers"));

            AnimationPackLibrary lib = AssetDatabase.LoadAssetAtPath<AnimationPackLibrary>(LibraryAssetPath);
            if (lib == null)
            {
                lib = ScriptableObject.CreateInstance<AnimationPackLibrary>();
                AssetDatabase.CreateAsset(lib, LibraryAssetPath);
            }

            lib.shyDancingWeight = 0.90f;
            lib.mcNaturalDanceWeight = 0.09f;
            lib.humanDanceRareWeight = 0.01f;

            lib.basicIdleClips.Clear();
            lib.basicWalkClips.Clear();
            lib.basicRunClips.Clear();
            lib.basicSprintClips.Clear();
            lib.basicJumpClips.Clear();
            lib.basicTurnClips.Clear();
            lib.basicSitClips.Clear();
            lib.shyDancingClips.Clear();
            lib.mcPianoClips.Clear();
            lib.mcBehaviorClips.Clear();
            lib.mcNaturalWalkClips.Clear();
            lib.mcNaturalDanceClips.Clear();
            lib.humanDanceRareClips.Clear();

            string[] guids = AssetDatabase.FindAssets("t:AnimationClip", new[] { "Assets" });
            int scanned = 0;

            foreach (string guid in guids)
            {
                string path = AssetDatabase.GUIDToAssetPath(guid);
                if (string.IsNullOrEmpty(path)) continue;

                UnityEngine.Object[] subAssets = AssetDatabase.LoadAllAssetsAtPath(path);
                foreach (UnityEngine.Object obj in subAssets)
                {
                    if (!(obj is AnimationClip clip)) continue;
                    if (clip.name.StartsWith("__preview__", StringComparison.OrdinalIgnoreCase)) continue;
                    scanned++;

                    string pLow = path.ToLowerInvariant();
                    string nLow = clip.name.ToLowerInvariant();
                    string combined = pLow + " " + nLow;

                    // 1) dance: Shy Dancing 1 (MocapDancer) -> 90% dos NPCs na festa
                    if (combined.Contains("shy") || combined.Contains("mocapdancer") || combined.Contains("132bpm"))
                    {
                        AddUnique(lib.shyDancingClips, clip);
                        continue;
                    }

                    // 2) Human Dance Animations FREE (Kevin Iglesias) -> 1% dos NPCs na festa
                    bool isKevin = combined.Contains("kevin iglesias") || combined.Contains("keviniglesias")
                        || combined.Contains("humanm@") || combined.Contains("humanf@") || combined.Contains("basicmotions");
                    if ((isKevin && combined.Contains("dance")) || combined.Contains("human dance"))
                    {
                        AddUnique(lib.humanDanceRareClips, clip);
                        continue;
                    }

                    // 3) MC Sample - Believable 3D Animations (Mocap Central) -> Piano, comportamento, andar natural, 9% danca
                    bool isMcSample = combined.Contains("mocap central") || combined.Contains("mocapcentral")
                        || combined.Contains("mc sample") || combined.Contains("mc_sample") || combined.Contains("believable")
                        || nLow.StartsWith("mc_") || nLow.StartsWith("mc ");
                    if (isMcSample)
                    {
                        if (combined.Contains("piano") || combined.Contains("keyboard"))
                            AddUnique(lib.mcPianoClips, clip);
                        else if (combined.Contains("dance") || combined.Contains("groove") || combined.Contains("club") || combined.Contains("party"))
                            AddUnique(lib.mcNaturalDanceClips, clip);
                        else if (combined.Contains("walk") || combined.Contains("stroll") || combined.Contains("pace"))
                            AddUnique(lib.mcNaturalWalkClips, clip);
                        else if (combined.Contains("talk") || combined.Contains("convo") || combined.Contains("chat")
                            || combined.Contains("gesture") || combined.Contains("behavior") || combined.Contains("idle")
                            || combined.Contains("look") || combined.Contains("react") || combined.Contains("wave")
                            || combined.Contains("stand") || combined.Contains("lean") || combined.Contains("listen"))
                            AddUnique(lib.mcBehaviorClips, clip);
                        continue;
                    }

                    // 4) Human Basic Motions FREE (Kevin Iglesias) -> locomocao base de personagens e NPCs
                    if (isKevin || combined.Contains("basic motion") || combined.Contains("basic_motion"))
                    {
                        if (nLow.Contains("sprint")) AddUnique(lib.basicSprintClips, clip);
                        else if (nLow.Contains("run")) AddUnique(lib.basicRunClips, clip);
                        else if (nLow.Contains("walk")) AddUnique(lib.basicWalkClips, clip);
                        else if (nLow.Contains("jump") || nLow.Contains("fall") || nLow.Contains("land")) AddUnique(lib.basicJumpClips, clip);
                        else if (nLow.Contains("turn")) AddUnique(lib.basicTurnClips, clip);
                        else if (nLow.Contains("sit")) AddUnique(lib.basicSitClips, clip);
                        else if (nLow.Contains("idle")) AddUnique(lib.basicIdleClips, clip);
                    }
                }
            }

            lib.neroBaseController = BuildOrUpdateNeroController(lib);
            lib.npcBaseController = BuildOrUpdateNpcController(lib);

            EditorUtility.SetDirty(lib);
            AssetDatabase.SaveAssets();
            AssetDatabase.Refresh();

            int basicTotal = lib.basicIdleClips.Count + lib.basicWalkClips.Count + lib.basicRunClips.Count
                + lib.basicSprintClips.Count + lib.basicJumpClips.Count + lib.basicTurnClips.Count + lib.basicSitClips.Count;
            int mcTotal = lib.mcPianoClips.Count + lib.mcBehaviorClips.Count + lib.mcNaturalWalkClips.Count + lib.mcNaturalDanceClips.Count;

            string report =
                $"[Album Experimental] Auto-Binder concluido ({scanned} clipes analisados):\n" +
                $"  • Human Basic Motions FREE (Locomocao Base): {basicTotal} clipes (Idle:{lib.basicIdleClips.Count}, Walk:{lib.basicWalkClips.Count}, Run:{lib.basicRunClips.Count}, Sprint:{lib.basicSprintClips.Count}, Jump:{lib.basicJumpClips.Count})\n" +
                $"  • dance: Shy Dancing 1 (90% Festa): {lib.shyDancingClips.Count} clipes\n" +
                $"  • MC Sample - Believable 3D (Seletivo): {mcTotal} clipes (Piano:{lib.mcPianoClips.Count}, Comportamento:{lib.mcBehaviorClips.Count}, Andar:{lib.mcNaturalWalkClips.Count}, Danca 9%:{lib.mcNaturalDanceClips.Count})\n" +
                $"  • Human Dance Animations FREE (1% Festa): {lib.humanDanceRareClips.Count} clipes\n" +
                $"  • Biblioteca guardada em: {LibraryAssetPath}";

            if (basicTotal == 0 || lib.shyDancingClips.Count == 0 || mcTotal == 0 || lib.humanDanceRareClips.Count == 0)
            {
                report += "\n\n[Aviso] Alguns packs ainda nao estao importados em Assets/. Abre Window -> Package Manager -> My Assets, importa os packs em falta e volta a correr este menu!";
                Debug.LogWarning(report);
            }
            else
            {
                Debug.Log(report);
            }

            EditorUtility.DisplayDialog("Auto-Binder dos 4 Packs de Animação", report, "OK");
        }

        private static AnimatorController BuildOrUpdateNeroController(AnimationPackLibrary lib)
        {
            AnimatorController ctrl = AnimatorController.CreateAnimatorControllerAtPath(NeroControllerPath);
            ctrl.AddParameter("Speed", AnimatorControllerParameterType.Float);
            ctrl.AddParameter("IsCrouching", AnimatorControllerParameterType.Bool);
            ctrl.AddParameter("IsGrounded", AnimatorControllerParameterType.Bool);
            ctrl.AddParameter("PunchStep", AnimatorControllerParameterType.Int);
            ctrl.AddParameter("IsPlayingPiano", AnimatorControllerParameterType.Bool);

            AnimatorStateMachine sm = ctrl.layers[0].stateMachine;

            AnimatorState idle = sm.AddState("Idle");
            idle.motion = FirstOrNull(lib.basicIdleClips);
            sm.defaultState = idle;

            AnimatorState walk = sm.AddState("Walk");
            walk.motion = FirstOrNull(lib.basicWalkClips) ?? FirstOrNull(lib.mcNaturalWalkClips);

            AnimatorState run = sm.AddState("Run");
            run.motion = FirstOrNull(lib.basicRunClips) ?? walk.motion;

            AnimatorState sprint = sm.AddState("Sprint");
            sprint.motion = FirstOrNull(lib.basicSprintClips) ?? run.motion;

            AnimatorState jump = sm.AddState("Jump");
            jump.motion = FirstOrNull(lib.basicJumpClips);

            AnimatorState piano = sm.AddState("Piano");
            piano.motion = FirstOrNull(lib.mcPianoClips) ?? FirstOrNull(lib.basicSitClips) ?? idle.motion;

            AddSpeedTransition(idle, walk, AnimatorConditionMode.Greater, 0.25f);
            AddSpeedTransition(walk, idle, AnimatorConditionMode.Less, 0.20f);
            AddSpeedTransition(walk, run, AnimatorConditionMode.Greater, 3.0f);
            AddSpeedTransition(run, walk, AnimatorConditionMode.Less, 2.6f);
            AddSpeedTransition(run, sprint, AnimatorConditionMode.Greater, 5.6f);
            AddSpeedTransition(sprint, run, AnimatorConditionMode.Less, 5.2f);

            AnimatorStateTransition toJump = sm.AddAnyStateTransition(jump);
            toJump.hasExitTime = false;
            toJump.duration = 0.08f;
            toJump.AddCondition(AnimatorConditionMode.IfNot, 0f, "IsGrounded");

            AnimatorStateTransition land = jump.AddTransition(idle);
            land.hasExitTime = false;
            land.duration = 0.12f;
            land.AddCondition(AnimatorConditionMode.If, 0f, "IsGrounded");

            AnimatorStateTransition toPiano = sm.AddAnyStateTransition(piano);
            toPiano.hasExitTime = false;
            toPiano.canTransitionToSelf = false;
            toPiano.duration = 0.18f;
            toPiano.AddCondition(AnimatorConditionMode.If, 0f, "IsPlayingPiano");

            AnimatorStateTransition exitPiano = piano.AddTransition(idle);
            exitPiano.hasExitTime = false;
            exitPiano.duration = 0.20f;
            exitPiano.AddCondition(AnimatorConditionMode.IfNot, 0f, "IsPlayingPiano");

            return ctrl;
        }

        private static AnimatorController BuildOrUpdateNpcController(AnimationPackLibrary lib)
        {
            AnimatorController ctrl = AnimatorController.CreateAnimatorControllerAtPath(NpcControllerPath);
            ctrl.AddParameter("Speed", AnimatorControllerParameterType.Float);
            ctrl.AddParameter("Talk", AnimatorControllerParameterType.Bool);
            ctrl.AddParameter("Flinch", AnimatorControllerParameterType.Trigger);
            ctrl.AddParameter("IsDancing", AnimatorControllerParameterType.Bool);

            AnimatorStateMachine sm = ctrl.layers[0].stateMachine;

            AnimatorState idle = sm.AddState("Idle");
            idle.motion = FirstOrNull(lib.basicIdleClips);
            sm.defaultState = idle;

            AnimatorState walk = sm.AddState("Walk");
            walk.motion = FirstOrNull(lib.basicWalkClips) ?? FirstOrNull(lib.mcNaturalWalkClips);

            AnimatorState run = sm.AddState("Run");
            run.motion = FirstOrNull(lib.basicRunClips) ?? walk.motion;

            AnimatorState talk = sm.AddState("Talk_Behavior");
            talk.motion = FirstOrNull(lib.mcBehaviorClips) ?? idle.motion;

            AnimatorState dance = sm.AddState("Dance_Party");
            dance.motion = FirstOrNull(lib.shyDancingClips)
                ?? FirstOrNull(lib.mcNaturalDanceClips)
                ?? FirstOrNull(lib.humanDanceRareClips)
                ?? idle.motion;

            AddSpeedTransition(idle, walk, AnimatorConditionMode.Greater, 0.20f);
            AddSpeedTransition(walk, idle, AnimatorConditionMode.Less, 0.15f);
            AddSpeedTransition(walk, run, AnimatorConditionMode.Greater, 2.8f);
            AddSpeedTransition(run, walk, AnimatorConditionMode.Less, 2.4f);

            AnimatorStateTransition toTalk = idle.AddTransition(talk);
            toTalk.hasExitTime = false;
            toTalk.duration = 0.20f;
            toTalk.AddCondition(AnimatorConditionMode.If, 0f, "Talk");

            AnimatorStateTransition exitTalk = talk.AddTransition(idle);
            exitTalk.hasExitTime = false;
            exitTalk.duration = 0.20f;
            exitTalk.AddCondition(AnimatorConditionMode.IfNot, 0f, "Talk");

            AnimatorStateTransition toDance = sm.AddAnyStateTransition(dance);
            toDance.hasExitTime = false;
            toDance.canTransitionToSelf = false;
            toDance.duration = 0.22f;
            toDance.AddCondition(AnimatorConditionMode.If, 0f, "IsDancing");

            AnimatorStateTransition exitDance = dance.AddTransition(idle);
            exitDance.hasExitTime = false;
            exitDance.duration = 0.22f;
            exitDance.AddCondition(AnimatorConditionMode.IfNot, 0f, "IsDancing");

            return ctrl;
        }

        private static void AddSpeedTransition(AnimatorState from, AnimatorState to, AnimatorConditionMode mode, float threshold)
        {
            AnimatorStateTransition tr = from.AddTransition(to);
            tr.hasExitTime = false;
            tr.duration = 0.16f;
            tr.AddCondition(mode, threshold, "Speed");
        }

        private static AnimationClip FirstOrNull(List<AnimationClip> list)
        {
            return (list != null && list.Count > 0) ? list[0] : null;
        }

        private static void AddUnique(List<AnimationClip> list, AnimationClip clip)
        {
            if (clip != null && !list.Contains(clip)) list.Add(clip);
        }
    }
}
#endif
