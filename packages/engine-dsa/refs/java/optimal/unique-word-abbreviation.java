import java.util.*;

class ValidWordAbbr {
    Map<String, Set<String>> groups = new HashMap<>();
    ValidWordAbbr(String[] dictionary) {
        for (String w : dictionary) groups.computeIfAbsent(abbr(w), x -> new HashSet<>()).add(w);
    }
    String abbr(String w) {
        if (w.length() <= 2) return w;
        return w.charAt(0) + String.valueOf(w.length() - 2) + w.charAt(w.length() - 1);
    }
    boolean isUnique(String word) {
        Set<String> g = groups.get(abbr(word));
        if (g == null) return true;
        return g.size() == 1 && g.contains(word);
    }
}

class Solution {
    public boolean[] solve(String[] dictionary, String[] queries) {
        ValidWordAbbr checker = new ValidWordAbbr(dictionary);
        boolean[] out = new boolean[queries.length];
        for (int i = 0; i < queries.length; i++) out[i] = checker.isUnique(queries[i]);
        return out;
    }
}
