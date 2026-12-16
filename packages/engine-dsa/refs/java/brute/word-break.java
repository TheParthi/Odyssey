import java.util.*;

class Solution {
    private String s;
    private Set<String> dict;

    private boolean can(int start) {
        if (start == s.length()) return true;
        for (int end = start + 1; end <= s.length(); end++)
            if (dict.contains(s.substring(start, end)) && can(end)) return true;
        return false;
    }

    public boolean solve(String s, String[] wordDict) {
        this.s = s;
        dict = new HashSet<>(Arrays.asList(wordDict));
        return can(0);
    }
}
