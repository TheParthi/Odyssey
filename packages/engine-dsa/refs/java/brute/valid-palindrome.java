import java.util.*;

class Solution {
    public boolean solve(String s) {
        StringBuilder clean = new StringBuilder();
        for (int i = 0; i < s.length(); i++) {
            char c = Character.toLowerCase(s.charAt(i));
            if ((c >= 'a' && c <= 'z') || (c >= '0' && c <= '9')) clean.append(c);
        }
        StringBuilder back = new StringBuilder();
        for (int j = clean.length() - 1; j >= 0; j--) back.append(clean.charAt(j));
        return clean.toString().equals(back.toString());
    }
}
