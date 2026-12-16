import java.util.*;

class Solution {
    public int[] solve(String s, int[][] queries) {
        int[] answer = new int[queries.length];
        for (int q = 0; q < queries.length; q++) {
            int l = queries[q][0];
            int r = queries[q][1];
            int count = 0;
            for (int i = l; i <= r; i++) {
                for (int j = i; j <= r; j++) {
                    if (s.charAt(i) == s.charAt(j)) {
                        count++;
                    }
                }
            }
            answer[q] = count;
        }
        return answer;
    }
}
