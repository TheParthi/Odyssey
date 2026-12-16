class Solution {
    public String solve(String file) {
        int records = 0, skipped = 0, total = 0;
        for (String raw : file.split("\n", -1)) {
            String line = raw.trim();
            if (line.isEmpty() || line.startsWith("#")) continue;
            int comma = line.indexOf(',');
            if (comma < 0 || line.indexOf(',', comma + 1) >= 0) { skipped++; continue; }
            String name = line.substring(0, comma).trim(), score = line.substring(comma + 1).trim();
            if (name.isEmpty() || !score.matches("\\d+") || score.replaceFirst("^0+(?=.)", "").length() > 3 || Integer.parseInt(score.replaceFirst("^0+(?=.)", "")) > 100) { skipped++; continue; }
            records++;
            total += Integer.parseInt(score.replaceFirst("^0+(?=.)", ""));
        }
        return "records " + records + ", skipped " + skipped + ", total " + total;
    }
}
