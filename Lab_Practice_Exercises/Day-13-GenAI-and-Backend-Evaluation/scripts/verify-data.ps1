# Shows what is stored in MySQL and what was published to Kafka. Needs $env:MYSQL_PWD set.
$mysql = "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe"
$kafka = "C:\kafka-tool\kafka_2.13-3.7.0"
$out = @()
$out += "== MySQL =="
$out += & $mysql -uroot -e "SELECT id,email FROM student_db.students; SELECT id,code FROM course_db.courses; SELECT * FROM marks_db.marks;" 2>$null
$log4j = "-Dlog4j.configuration=file:$($kafka -replace '\\','/')/config/tools-log4j.properties"
foreach ($t in "student-registered", "marks-published") {
    $out += "== Kafka topic $t =="
    $out += & java $log4j -cp "$kafka\libs\*" kafka.tools.ConsoleConsumer --bootstrap-server localhost:9092 --topic $t --from-beginning --timeout-ms 8000 2>$null
}
$out | Set-Content (Join-Path $PSScriptRoot "verify-result.txt")
