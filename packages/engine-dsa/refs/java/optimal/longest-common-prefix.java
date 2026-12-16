import java.util.*;

class Solution {
    public String solve(String[] words) {
        String first = words[0];
        for (int k = 0; k < first.length(); k++)
            for (String w : words)
                if (k >= w.length() || w.charAt(k) != first.charAt(k)) return first.substring(0, k);
        return first;
    }
}
