import java.util.*;

class Solution {
    public int[] solve(String s) {
        int vowels = 0, consonants = 0, spaces = 0;
        for (int i = 0; i < s.length(); i++) {
            char ch = s.charAt(i);
            char low = Character.toLowerCase(ch);
            if ("aeiou".indexOf(low) >= 0) vowels++;
            else if (low >= 'a' && low <= 'z') consonants++;
            else if (ch == ' ') spaces++;
        }
        return new int[] { vowels, consonants, spaces };
    }
}
