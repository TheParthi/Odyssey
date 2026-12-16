import java.util.*;

class Solution {
    public String[] solve(String s) {
        List<String> res = new ArrayList<>();
        for (int i = 0; i + 1 < s.length(); i++)
            if (s.charAt(i) == '+' && s.charAt(i + 1) == '+')
                res.add(s.substring(0, i) + "--" + s.substring(i + 2));
        return res.toArray(new String[0]);
    }
}
