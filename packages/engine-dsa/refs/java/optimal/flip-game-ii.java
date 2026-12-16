import java.util.*;

class Solution {
    public boolean solve(String s) {
        String[] parts = s.split("-", -1);
        int top = 0;
        for (String p : parts) top = Math.max(top, p.length());
        int[] g = new int[top + 1];
        for (int len = 2; len <= top; len++) {
            Set<Integer> seen = new HashSet<>();
            for (int a = 0; a + 2 <= len; a++) seen.add(g[a] ^ g[len - 2 - a]);
            int m = 0;
            while (seen.contains(m)) m++;
            g[len] = m;
        }
        int total = 0;
        for (String p : parts) total ^= g[p.length()];
        return total != 0;
    }
}
