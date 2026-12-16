import java.util.*;

class Solution {
    public String solve(String s) {
        String[] w = {"zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"};
        Map<String, Character> digit = new HashMap<>();
        for (int d = 0; d < 10; d++) digit.put(w[d], (char) ('0' + d));
        StringBuilder out = new StringBuilder();
        int i = 0, n = s.length();
        while (i < n) {
            int len = 3;
            while (len <= 5 && !digit.containsKey(s.substring(i, Math.min(n, i + len)))) len++;
            if (len <= 5) { out.append(digit.get(s.substring(i, i + len))); i += len; }
            else i++;
        }
        return out.toString();
    }
}
