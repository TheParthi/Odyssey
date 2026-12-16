import java.util.*;

class Solution {
    public int[] solve(int[] arr) {
        int[] cur = arr.clone();
        while (true) {
            int[] next = cur.clone();
            for (int i = 1; i < cur.length - 1; i++) {
                if (cur[i] < cur[i - 1] && cur[i] < cur[i + 1]) next[i]++;
                else if (cur[i] > cur[i - 1] && cur[i] > cur[i + 1]) next[i]--;
            }
            if (Arrays.equals(next, cur)) return cur;
            cur = next;
        }
    }
}
