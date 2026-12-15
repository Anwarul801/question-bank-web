"use client";

import { IdsStudy } from "@/components/study/IdsStudy";
import { useProgress } from "@/components/study/ProgressProvider";
import { Icon } from "@/components/ui/Icon";
import { bn } from "@/lib/bn";
import { mistakes } from "@/lib/progress";

/** ভুলগুলো: wrong answers, newest first (app MistakesScreen). Answer again; a right answer takes it off the list. */
export function MistakesView() {
  const { progress, clearMistake } = useProgress();
  return (
    <IdsStudy
      icon="alert"
      title="ভুলগুলো আবার দেখুন"
      sub="যে প্রশ্নগুলোর উত্তর ভুল দিয়েছিলেন। আবার উত্তর দিন: ঠিক হলে তালিকা থেকে চলে যাবে।"
      pick={mistakes}
      defaultMode="practice"
      emptyTitle="কোনো ভুল উত্তর জমা নেই"
      emptySub="প্র্যাকটিস মোডে বা প্র্যাকটিস টেস্টে ভুল উত্তর দিলে প্রশ্নটি এখানে আসবে, যাতে পরে আবার চেষ্টা করতে পারেন।"
      top={(list) => {
        const fixed = list.filter((q) => progress.answers[q.id] === true).length;
        const left = list.filter((q) => progress.answers[q.id] === false).length;
        return (
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-0.5 rounded-[20px] border border-line bg-surface p-4">
              <span className="text-sm text-muted">এখনো ভুল</span>
              <strong className="font-display text-3xl text-brand">{bn(left)}</strong>
            </div>
            <div className="flex flex-col gap-0.5 rounded-[20px] border border-line bg-surface p-4">
              <span className="text-sm text-muted">এবার ঠিক হয়েছে</span>
              <strong className="font-display text-3xl text-ok">{bn(fixed)}</strong>
            </div>
          </div>
        );
      }}
      extra={(q, h) => (
        <button
          type="button"
          onClick={() => {
            clearMistake(q.id);
            h.hide(q.id);
          }}
          className="flex h-10 items-center gap-1.5 rounded-full border border-line px-3.5 text-sm font-semibold text-muted transition hover:border-brand hover:text-brand"
        >
          <Icon name="trash" size={15} />
          তালিকা থেকে সরান
        </button>
      )}
    />
  );
}
