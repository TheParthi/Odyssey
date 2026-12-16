import java.util.*;

class Solution {
    public int solve(String s) {
        List<Character> letters = new ArrayList<>();
        for (char ch : s.toCharArray()) if (!letters.contains(ch)) letters.add(ch);
        int[] counts = new int[letters.size()];
        for (int k = 0; k < letters.size(); k++) {
            int c = 0;
            for (int j = 0; j < s.length(); j++) if (s.charAt(j) == letters.get(k)) c++;
            counts[k] = c;
        }
        int total = 0;
        for (int rank = 0; rank < counts.length; rank++) {
            int top = 0;
            for (int k = 1; k < counts.length; k++) if (counts[k] > counts[top]) top = k;
            total += counts[top] * (rank / 9 + 1);
            counts[top] = -1;
        }
        return total;
    }
}
