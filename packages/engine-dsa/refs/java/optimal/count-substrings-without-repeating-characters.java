import java.util.*;

class Solution {
    public int solve(String s) {
        int[] last = new int[26];
        Arrays.fill(last, -1);
        int left = 0, answer = 0;
        for (int j = 0; j < s.length(); j++) {
            int c = s.charAt(j) - 'a';
            if (last[c] >= left) left = last[c] + 1;
            last[c] = j;
            answer += j - left + 1;
        }
        return answer;
    }
}
