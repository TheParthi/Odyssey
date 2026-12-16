import java.util.*;

class Solution {
    public String solve(String line) {
        String stream = line + "\n";
        StringBuilder out = new StringBuilder();
        int i = 0;
        while (stream.charAt(i) != '\n') {
            out.append(stream.charAt(i));
            i++;
        }
        return out.toString() + "\n";
    }
}
