---------------------------- MODULE LessonProgress ----------------------------
(* Learner progress for ONE lesson, as implemented in js/store.js, js/lesson.js
   and js/quiz.js (after the 2026-12-07 fixes).
   - written: the lesson file exists (catalog "built" flag); fixed for a lesson.
   - "Mark lesson complete" / undo is shown only on written lessons.
   - Quizzes exist only on written lessons. Each attempt here answers every item.
     store.recordQuiz adds 1 to misses[item] for each wrong item and clears the
     count for each item answered correctly.
   - store.isWeak: attempted and (latest score < 70% or some item missed >= 2 times
     in a row).
   Two quiz items keep the model small (70% of 2 items means both correct).
   Before the fixes, MarkComplete had no "written" guard and correct answers did
   not clear misses; TLC found both rules below broken (see README). *)
EXTENDS Naturals, FiniteSets

Items == {"a", "b"}
MaxMiss == 3

VARIABLES written, done, attempted, lastWrong, misses
vars == <<written, done, attempted, lastWrong, misses>>

Pass(w)  == 10 * (Cardinality(Items) - Cardinality(w)) >= 7 * Cardinality(Items)
Weak     == attempted /\ (~Pass(lastWrong) \/ \E i \in Items : misses[i] >= 2)

Init == /\ written \in BOOLEAN
        /\ done = FALSE
        /\ attempted = FALSE
        /\ lastWrong = {}
        /\ misses = [i \in Items |-> 0]

MarkComplete == /\ written
                /\ ~done
                /\ done' = TRUE
                /\ UNCHANGED <<written, attempted, lastWrong, misses>>

UndoComplete == /\ done
                /\ done' = FALSE
                /\ UNCHANGED <<written, attempted, lastWrong, misses>>

TakeQuiz == /\ written
            /\ \E w \in SUBSET Items :
                 /\ attempted' = TRUE
                 /\ lastWrong' = w
                 /\ misses' = [i \in Items |-> IF i \in w THEN misses[i] + 1 ELSE 0]
            /\ UNCHANGED <<written, done>>

(* A planned lesson has nothing to do yet: it waits until it is written. *)
Waiting == ~written /\ UNCHANGED vars

Next == MarkComplete \/ UndoComplete \/ TakeQuiz \/ Waiting
Spec == Init /\ [][Next]_vars

(* Rules the learner can rely on *)
TypeOK == /\ written \in BOOLEAN /\ done \in BOOLEAN /\ attempted \in BOOLEAN
          /\ lastWrong \subseteq Items /\ misses \in [Items -> Nat]
CompleteOnlyIfWritten == done => written
PerfectQuizClearsFlag == (attempted /\ lastWrong = {}) => ~Weak

Bound == \A i \in Items : misses[i] <= MaxMiss
=============================================================================
