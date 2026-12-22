---
name: pane-motion-study
description: Investigate Pane UI animation fidelity, frame drops, blank frames and handoffs on web and React Native. Use for Lumia or MetroWeb comparisons, Start waves, swipes, heading motion, in-app transitions, interruption and reduced motion.
---

# Study a motion change

1. Identify the exact start, input and settled destination in both directions. Read the [motion notes](../../../docs/windows-phone-motion.md) and the [motion source map](../../../docs/cross-sdk.md#motion). Identify the reference device, OS, source and time range. Distinguish Lumia footage, MetroWeb behavior and a Pane baseline. State when evidence is missing, cut or inferred.
2. Record the failing journey at normal speed. Match viewport, content and scroll where possible. Observe first response, last outgoing pixels, first incoming pixels, heading and body positions, and final rest. Inspect individual frames and compare at 0.25×. Align by input if visible or label the first visual change as the alignment point. Keep the original elapsed times.
3. Locate the cause before changing curves. Check the page stack and host lifecycle for blank intervals, role registration and measurement for misplaced headings, and renderer work for dropped frames. Check source and destination ownership on interruption. A delayed first frame and a long animation require different fixes.
4. Change shared tracks or routing policy once when both renderers need the rule. Keep browser and native translation in their respective renderers. Cover the start, intermediate and final samples, reversal and completion. Avoid per-screen timers.
5. Repeat with the same input at normal speed, reduced motion and rapid Back or Home. During return, tap a different visible tile before it settles. Record actual input time, per-frame displacement and frame intervals on phone and desktop. Compare the smooth default and explicit reference profiles separately. Run [focused and integration checks](../../../docs/cross-sdk.md#verification). State what was observed, what was measured and which platform still needs verification. Keep local recordings and review pages under ignored `quality-results/`. Link to external references at their publishers.

For a state-changing return, inspect the outgoing title and actions until the final frame. Try removing the selected record in the same action as Home. The stack should retain its previous render while the destination shows fresh data. Repeat with motion off and check focus, announcements and the next visit.
