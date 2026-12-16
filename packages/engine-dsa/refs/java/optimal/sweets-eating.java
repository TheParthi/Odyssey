import java.util.*;

class Solution {
    public int[] solve(int[] penalty, int m) {
        int[] a = penalty.clone();
        Arrays.sort(a);
        int[] answer = new int[a.length];
        int prefix = 0;
        for (int k = 1; k <= a.length; k++) {
            prefix += a[k - 1];
            int earlier = k > m ? answer[k - m - 1] : 0;
            answer[k - 1] = prefix + earlier;
        }
        return answer;
    }
}
