import java.util.*;

class Solution {
    public int solve(int[] heights) {
        int n = heights.length;
        List<List<Integer>> kids = new ArrayList<>();
        for (int i = 0; i < n; i++) kids.add(new ArrayList<>());
        int[] stack = new int[n];
        int sp = 0;
        for (int i = 0; i < n; i++) {
            while (sp > 0 && heights[stack[sp - 1]] < heights[i]) kids.get(i).add(stack[--sp]);
            stack[sp++] = i;
        }
        sp = 0;
        for (int i = n - 1; i >= 0; i--) {
            while (sp > 0 && heights[stack[sp - 1]] < heights[i]) kids.get(i).add(stack[--sp]);
            stack[sp++] = i;
        }
        int[] dp = new int[n];
        int answer = 0;
        Deque<int[]> work = new ArrayDeque<>();
        for (int root = 0; root < n; root++) {
            if (dp[root] == 0) {
                work.push(new int[] { root, 0 });
                while (!work.isEmpty()) {
                    int[] top = work.pop();
                    int i = top[0], idx = top[1];
                    List<Integer> ks = kids.get(i);
                    if (idx < ks.size()) {
                        work.push(new int[] { i, idx + 1 });
                        int j = ks.get(idx);
                        if (dp[j] == 0) work.push(new int[] { j, 0 });
                    } else {
                        int best = 0;
                        for (int j : ks) best = Math.max(best, dp[j]);
                        dp[i] = best + 1;
                    }
                }
            }
            answer = Math.max(answer, dp[root]);
        }
        return answer;
    }
}
