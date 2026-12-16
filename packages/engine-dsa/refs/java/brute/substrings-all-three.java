import java.util.*;

class Solution {
    public int solve(String s) {
        int total = 0;
        for (int i = 0; i < s.length(); i++) {
            int[] seen = new int[3];
            for (int j = i; j < s.length(); j++) {
                seen[s.charAt(j) - 'a'] = 1;
                if (seen[0] + seen[1] + seen[2] == 3) total++;
            }
        }
        return total;
    }
}
