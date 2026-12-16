import java.util.*;

class Solution {
    public String solve(String s) {
        String[] words = s.split(" ", -1);
        for (int i = 0; i < words.length; i++) {
            boolean wins = true;
            for (int j = 0; j < words.length; j++) {
                if (words[j].length() > words[i].length() || (j < i && words[j].length() == words[i].length())) wins = false;
            }
            if (wins) return words[i];
        }
        return "";
    }
}
