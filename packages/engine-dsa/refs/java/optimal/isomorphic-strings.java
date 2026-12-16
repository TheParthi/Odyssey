import java.util.*;

class Solution {
    public boolean solve(String s, String t) {
        Map<Character, Character> sToT = new HashMap<>(), tToS = new HashMap<>();
        for (int i = 0; i < s.length(); i++) {
            char a = s.charAt(i), b = t.charAt(i);
            if ((sToT.containsKey(a) && sToT.get(a) != b) || (tToS.containsKey(b) && tToS.get(b) != a)) return false;
            sToT.put(a, b);
            tToS.put(b, a);
        }
        return true;
    }
}
