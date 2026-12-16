import java.util.*;

class Solution {
    public int solve(String s) {
        int count = 0;
        for (int i = 0; i < s.length(); i++) {
            int mask = 0;
            for (int j = i; j < s.length(); j++) {
                mask ^= 1 << (s.charAt(j) - 97);
                if ((mask & (mask - 1)) == 0) count++;
            }
        }
        return count;
    }
}
