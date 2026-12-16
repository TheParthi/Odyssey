import java.util.*;

class Solution {
    private static final String[] KEYS = { "", "", "abc", "def", "ghi", "jkl", "mno", "pqrs", "tuv", "wxyz" };

    public String[] solve(String digits) {
        List<String> out = new ArrayList<>();
        int len = digits.length();
        long total = 1;
        for (int i = 0; i < len; i++) total *= 4;
        for (long code = 0; code < total; code++) {
            char[] word = new char[len];
            long c = code;
            boolean ok = true;
            for (int p = len - 1; p >= 0; p--) {
                String letters = KEYS[digits.charAt(p) - '0'];
                int idx = (int) (c % 4);
                if (idx < letters.length()) word[p] = letters.charAt(idx);
                else ok = false;
                c /= 4;
            }
            if (ok) out.add(new String(word));
        }
        return out.toArray(new String[0]);
    }
}
