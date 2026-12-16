import java.util.*;

class Solution {
    public int solve(String s) {
        int count = 0;
        for (int i = 0; i < s.length(); i++) {
            int j = i;
            while (j < s.length() && s.charAt(j) == s.charAt(i)) {
                count++;
                j++;
            }
        }
        return count;
    }
}
