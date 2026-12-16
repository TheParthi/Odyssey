import java.util.*;

class Solution {
    public int solve(int[][] stones) {
        int n = stones.length;
        boolean[] seen = new boolean[n];
        int groups = 0;
        for (int s = 0; s < n; s++) {
            if (seen[s]) continue;
            groups++;
            seen[s] = true;
            ArrayDeque<Integer> stack = new ArrayDeque<>();
            stack.push(s);
            while (!stack.isEmpty()) {
                int i = stack.pop();
                for (int j = 0; j < n; j++) {
                    if (seen[j] || (stones[j][0] != stones[i][0] && stones[j][1] != stones[i][1])) continue;
                    seen[j] = true;
                    stack.push(j);
                }
            }
        }
        return n - groups;
    }
}
