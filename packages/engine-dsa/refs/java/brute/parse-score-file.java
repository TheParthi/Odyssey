import java.util.*;

class Solution {
    String file;
    String readLine(int k) {
        return file.split("\n", -1)[k];
    }
    public String solve(String file) {
        this.file = file;
        int count = file.split("\n", -1).length;
        int records = 0, skipped = 0;
        long total = 0;
        for (int k = 0; k < count; k++) {
            String line = readLine(k).strip();
            if (line.isEmpty() || line.startsWith("#")) continue;
            String[] parts = line.split(",", -1);
            String name = parts[0].strip();
            String score = parts.length == 2 ? parts[1].strip() : "";
            if (name.isEmpty() || !score.matches("[0-9]+") || Double.parseDouble(score) > 100) { skipped++; continue; }
            records++;
            total += Long.parseLong(score);
        }
        return "records " + records + ", skipped " + skipped + ", total " + total;
    }
}
