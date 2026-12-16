import java.util.*;

class Solution {
    public int[] solve(int[] arrival, int[] state) {
        int n = arrival.length;
        int[] ans = new int[n];
        Arrays.fill(ans, -1);
        int[][] q = { new int[n], new int[n] };
        int[] head = new int[2], tail = new int[2];
        int t = 0, last = 1, i = 0;
        while (i < n || head[0] < tail[0] || head[1] < tail[1]) {
            while (i < n && arrival[i] <= t) { q[state[i]][tail[state[i]]++] = i; i++; }
            boolean w0 = head[0] < tail[0], w1 = head[1] < tail[1];
            if (w0 && w1) ans[q[last][head[last]++]] = t;
            else if (w0 || w1) { last = w0 ? 0 : 1; ans[q[last][head[last]++]] = t; }
            else last = 1;
            t++;
        }
        return ans;
    }
}
