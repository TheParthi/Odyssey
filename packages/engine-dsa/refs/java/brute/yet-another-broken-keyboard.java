import java.util.*;

class Solution {
    public int solve(String s, String[] keys) {
        HashSet<Character> ok = new HashSet<>();
        for (String k : keys) if (!k.isEmpty()) ok.add(k.charAt(0));
        int count = 0;
        for (int i = 0; i < s.length(); i++)
            for (int j = i; j < s.length(); j++) {
                boolean typeable = true;
                for (int p = i; p <= j; p++) if (!ok.contains(s.charAt(p))) typeable = false;
                if (typeable) count++;
            }
        return count;
    }
}
