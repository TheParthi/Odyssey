import java.util.*;

class Solution {
    public int[] solve(String s) {
        int v = 0, c = 0, d = 0, sp = 0;
        for (int i = 0; i < s.length(); i++) {
            int ch = s.charAt(i), low = ch | 32;
            boolean letter = low >= 97 && low <= 122;
            if (ch == 32) sp++;
            else if (ch >= 48 && ch <= 57) d++;
            else if (letter && "aeiou".indexOf((char) low) >= 0) v++;
            else if (letter) c++;
        }
        return new int[] { v, c, d, sp };
    }
}
