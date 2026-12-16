import java.util.*;

class Solution {
    public String solve(String s) {
        String[] words = s.split(" ", -1);
        List<String> fixed = new ArrayList<>();
        for (String word : words) {
            if (word.length() == 1) {
                fixed.add(word.toUpperCase());
            } else {
                String first = word.substring(0, 1).toUpperCase();
                String middle = word.substring(1, word.length() - 1);
                String last = word.substring(word.length() - 1).toUpperCase();
                fixed.add(first + middle + last);
            }
        }
        return String.join(" ", fixed);
    }
}
