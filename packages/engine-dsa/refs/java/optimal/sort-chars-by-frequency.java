import java.util.*;

class Solution {
    public String[] solve(String s) {
        int[] count = new int[26];
        for (char ch : s.toCharArray()) count[ch - 'a']++;
        List<String> out = new ArrayList<>();
        for (int f = s.length(); f >= 1; f--)
            for (int c = 0; c < 26; c++)
                if (count[c] == f) out.add(String.valueOf((char) ('a' + c)));
        return out.toArray(new String[0]);
    }
}
