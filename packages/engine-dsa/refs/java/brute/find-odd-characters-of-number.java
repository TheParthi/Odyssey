import java.util.*;

class Solution {
    public int solve(int n) {
        String[] words = {"zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"};
        StringBuilder sb = new StringBuilder();
        for (char d : String.valueOf(n).toCharArray()) sb.append(words[d - '0']);
        String s = sb.toString();
        int odd = 0;
        for (int i = 0; i < s.length(); i++) {
            if (s.indexOf(s.charAt(i)) != i) continue;
            int count = 0;
            for (int j = 0; j < s.length(); j++) if (s.charAt(j) == s.charAt(i)) count++;
            if (count % 2 == 1) odd++;
        }
        return odd;
    }
}
