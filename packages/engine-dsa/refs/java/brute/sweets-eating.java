import java.util.*;

class Solution {
    public int[] solve(int[] penalty, int m) {
        int[] a = penalty.clone();
        Arrays.sort(a);
        int[] answer = new int[a.length];
        for (int k = 1; k <= a.length; k++) {
            int total = 0;
            for (int j = 0; j < k; j++) {
                int day = j / m + 1;
                total += day * a[k - 1 - j];
            }
            answer[k - 1] = total;
        }
        return answer;
    }
}
