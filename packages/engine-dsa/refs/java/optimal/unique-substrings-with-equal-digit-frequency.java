import java.util.*;

class Solution {
    public int solve(String s) {
        List<int[]> next = new ArrayList<>();
        List<Boolean> counted = new ArrayList<>();
        next.add(new int[10]);
        counted.add(false);
        int answer = 0;
        for (int i = 0; i < s.length(); i++) {
            int[] cnt = new int[10];
            int kinds = 0, top = 0, node = 0;
            for (int j = i; j < s.length(); j++) {
                int d = s.charAt(j) - '0';
                if (cnt[d]++ == 0) kinds++;
                top = Math.max(top, cnt[d]);
                if (next.get(node)[d] == 0) {
                    next.add(new int[10]);
                    counted.add(false);
                    next.get(node)[d] = next.size() - 1;
                }
                node = next.get(node)[d];
                if (!counted.get(node) && top * kinds == j - i + 1) {
                    counted.set(node, true);
                    answer++;
                }
            }
        }
        return answer;
    }
}
