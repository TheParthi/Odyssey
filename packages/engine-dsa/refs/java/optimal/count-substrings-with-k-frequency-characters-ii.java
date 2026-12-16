import java.util.*;

class Solution {
    public int solve(String s, int k) {
        int[] count = new int[128];
        int left = 0;
        long answer = 0;
        for (int right = 0; right < s.length(); right++) {
            char ch = s.charAt(right);
            count[ch]++;
            while (count[ch] >= k) { count[s.charAt(left)]--; left++; }
            answer += left;
        }
        return (int) answer;
    }
}
