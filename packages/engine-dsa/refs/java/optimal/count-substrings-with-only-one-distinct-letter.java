import java.util.*;

class Solution {
    public int solve(String s) {
        int count = 0, run = 0;
        for (int i = 0; i < s.length(); i++) {
            if (i > 0 && s.charAt(i) == s.charAt(i - 1)) run++;
            else run = 1;
            count += run;
        }
        return count;
    }
}
