import java.util.*;

class Solution {
    public String solve(String s, int k) {
        int[] cnt = new int[26];
        for (char ch : s.toCharArray()) cnt[ch - 'a']++;
        PriorityQueue<Integer> heap = new PriorityQueue<>((a, b) -> cnt[a] != cnt[b] ? Integer.compare(cnt[b], cnt[a]) : Integer.compare(a, b));
        for (int i = 0; i < 26; i++) if (cnt[i] > 0) heap.add(i);
        Deque<Integer> wait = new ArrayDeque<>();
        StringBuilder out = new StringBuilder();
        while (!heap.isEmpty()) {
            int x = heap.poll();
            out.append((char) ('a' + x));
            cnt[x]--;
            wait.add(x);
            if (wait.size() >= k) {
                int back = wait.poll();
                if (cnt[back] > 0) heap.add(back);
            }
        }
        return out.length() == s.length() ? out.toString() : "";
    }
}
