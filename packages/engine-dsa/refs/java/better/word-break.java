import java.util.*;

class Solution {
    private String s;
    private Set<String> dict;
    private Boolean[] memo;

    private boolean can(int start) {
        if (start == s.length()) return true;
        if (memo[start] != null) return memo[start];
        for (int end = start + 1; end <= s.length(); end++)
            if (dict.contains(s.substring(start, end)) && can(end)) return memo[start] = true;
        return memo[start] = false;
    }

    public boolean solve(String s, String[] wordDict) {
        this.s = s;
        dict = new HashSet<>(Arrays.asList(wordDict));
        memo = new Boolean[s.length()];
        return can(0);
    }
}
