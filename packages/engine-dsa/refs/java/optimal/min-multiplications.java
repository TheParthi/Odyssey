import java.util.*;

class Solution {
    public int solve(int[] arr, int start, int end, int mod) {
        int[] steps = new int[mod];
        Arrays.fill(steps, -1);
        steps[start] = 0;
        ArrayDeque<Integer> queue = new ArrayDeque<>();
        queue.add(start);
        while (!queue.isEmpty()) {
            int v = queue.poll();
            if (v == end) return steps[v];
            for (int a : arr) {
                int w = (int) (((long) v * a) % mod);
                if (steps[w] != -1) continue;
                steps[w] = steps[v] + 1;
                queue.add(w);
            }
        }
        return -1;
    }
}
