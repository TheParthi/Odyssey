import java.util.*;

class Solution {
    public String[] solve(String[] s) {
        List<String> out = new ArrayList<>();
        for (int i = s.length - 1; i >= 0; i--) out.add(s[i]);
        for (int i = 0; i < s.length; i++) s[i] = out.get(i);
        return s;
    }
}
