import java.util.*;

class Solution {
    public int solve(int[] arr) {
        int n = arr.length;
        long[] best = new long[n];
        long answer = 0;
        for (int i = 0; i < n; i++) {
            best[i] = arr[i];
            for (int j = 0; j < i; j++)
                if (arr[j] < arr[i] && best[j] + arr[i] > best[i]) best[i] = best[j] + arr[i];
            answer = Math.max(answer, best[i]);
        }
        return (int) answer;
    }
}
