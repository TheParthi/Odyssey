import java.util.*;

class Solution {
    public int[] solve(String s) {
        String vows = "aeiouAEIOU";
        int vowels = 0;
        for (int i = 0; i < s.length(); i++) if (vows.indexOf(s.charAt(i)) >= 0) vowels++;
        int consonants = 0;
        for (int i = 0; i < s.length(); i++) {
            char ch = s.charAt(i);
            boolean letter = (ch >= 'a' && ch <= 'z') || (ch >= 'A' && ch <= 'Z');
            if (letter && vows.indexOf(ch) < 0) consonants++;
        }
        int spaces = 0;
        for (int i = 0; i < s.length(); i++) if (s.charAt(i) == ' ') spaces++;
        return new int[] { vowels, consonants, spaces };
    }
}
