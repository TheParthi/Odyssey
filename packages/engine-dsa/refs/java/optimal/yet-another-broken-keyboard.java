import java.util.*;

class Solution {
    public int solve(String s, String[] keys) {
        boolean[] ok = new boolean[65536];
        for (String key : keys) if (!key.isEmpty()) ok[key.charAt(0)] = true;
        long run = 0, count = 0;
        for (int i = 0; i < s.length(); i++) {
            run = ok[s.charAt(i)] ? run + 1 : 0;
            count += run;
        }
        return (int) count;
    }
}
