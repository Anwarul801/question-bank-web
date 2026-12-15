"use client";

import { IdsStudy } from "@/components/study/IdsStudy";

/** বুকমার্ক: questions the learner saved (app BookmarksScreen), newest first. */
export function BookmarksView() {
  return (
    <IdsStudy
      icon="bookmark"
      title="বুকমার্ক"
      sub="যে প্রশ্নগুলো সেভ করে রেখেছেন, নতুনগুলো আগে। অ্যাপে সেভ করাগুলোও এখানে আসে।"
      pick={(p) => [...p.bookmarks].reverse()}
      emptyTitle="এখনো কোনো প্রশ্ন বুকমার্ক করেননি"
      emptySub="প্রশ্নের নিচে “সেভ করুন” চাপলে প্রশ্নটি এখানে জমা থাকবে, পরে আবার পড়তে পারবেন।"
    />
  );
}
