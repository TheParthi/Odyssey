import java.util.*;

class Solution {
    private static final String[] KEYS = {"", "", "abc", "def", "ghi", "jkl", "mno", "pqrs", "tuv", "wxyz"};
    private final List<String> out = new ArrayList<>();
    private String digits;

    public String[] solve(String digits) {
        this.digits = digits;
        go(0, "");
        return out.toArray(new String[0]);
    }

    private void go(int i, String word) {
        if (i == digits.length()) { out.add(word); return; }
        for (char ch : KEYS[digits.charAt(i) - '0'].toCharArray()) go(i + 1, word + ch);
    }
}
