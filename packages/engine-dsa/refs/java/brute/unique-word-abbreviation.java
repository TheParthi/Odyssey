import java.util.*;

class Solution {
    public boolean[] solve(String[] dictionary, String[] queries) {
        ValidWordAbbr checker = new ValidWordAbbr(dictionary);
        boolean[] out = new boolean[queries.length];
        for (int i = 0; i < queries.length; i++) {
            out[i] = checker.isUnique(queries[i]);
        }
        return out;
    }
}

class ValidWordAbbr {
    private final String[] dict;

    ValidWordAbbr(String[] dictionary) {
        this.dict = dictionary;
    }

    private String abbr(String w) {
        if (w.length() <= 2) {
            return w;
        }
        return w.charAt(0) + String.valueOf(w.length() - 2) + w.charAt(w.length() - 1);
    }

    boolean isUnique(String word) {
        String target = abbr(word);
        for (String d : dict) {
            if (abbr(d).equals(target) && !d.equals(word)) {
                return false;
            }
        }
        return true;
    }
}
