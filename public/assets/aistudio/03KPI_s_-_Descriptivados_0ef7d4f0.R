## Lectura de los datos
## Garantizando que la ruta en donde quedó guardado es la misma que 
## surge de correr el siguiente código

getwd()

setwd('~/Desktop/mercadeo2016mac/0VARIOSHUGO/basesdatos/')

library(purrr)

estados15<-readRDS(file="estadossuper2015.rds")
## Exportar la base
write.csv(estados15, file = "estados15.csv")


## Ver la data, las primeras 5 filas
head(estados15,5)
## Ver la estructura de los datos
str(estados15)

## Cambiar el tipo de datos a las siguientes variables
estados15$CIIU2<-as.factor(estados15$CIIU)
estados15$NIT<-as.character(estados15$NIT)

### Vamos a crear dos objetos que tengan las variables numéricas y de caracter
### de manera separada

### Primero las numéricas
## Guardar la posición de las variables que son numéricas
estadnumericos <- sapply(estados15, is.numeric)
## Crear el objeto estadnum que contiene sólo las variables numéricas
estadnum<- estados15[ , estadnumericos]

### Ahora los factores
## Guardar la posición de las variables que son factores
estadfactores <- sapply(estados15, is.factor)
## Crear el objeto estadfact que contiene sólo las variables de tipo factor
estadfact<- estados15[ , estadfactores]

#### Con lo anterior se realizan descriptivas de las variables numéricas

library(psych)
#creo una función para el coeficiente de variación
#pues la librería no lo obtiene ni R lo tiene
CV <- function(var){(sd(var)/mean(var))*100}
#luego lo calculo para todas las columnas
cvs<-apply(estadnum,2,CV)
#obtengo la descriptiva
numdescriptive<-describe(estadnum)
#uno el Coeficiente de variación
numdescriptive<-cbind(numdescriptive,cvs)
numdescriptive

#### Para las variables categóricas

deptos<-table(estadfact$DEPARTAMENTO)
## Gráfico de barras
barplot(deptos,main="Empresas x Departamento", 
        ylab="# de empresas", cex.names=0.5, las=2)
## Tabla de proporciones de departamentos
prop.table(deptos)

###### Preparación de datos
# Transformación a millones para hacer más entendible los datos
estadnum2<-estadnum/1000

## Un nuevo data frame completo con los datos convertidos a millones
estad1<-cbind(estadfact,estadnum2)

### Revisión de los cuantiles 

quantile(estad1$`UTILIDAD ANTES DE IMPUESTOS`,c(.05,.95))

quantile(estad1$`UTILIDAD ANTES DE IMPUESTOS`,c(.01,.99))

quantile(estad1$`UTILIDAD ANTES DE IMPUESTOS`,c(.005,.995))

quantile(estad1$`UTILIDAD ANTES DE IMPUESTOS`,c(.001,.999))


### Se efectuan las operaciones de corte del 5% por abajo y por arriba

estad2<-subset(estad1,estad1$`41 INGRESOS OPERACIONALES `<=500000 & estad1$`41 INGRESOS OPERACIONALES `>=12)

t1<-quantile(estad1$`UTILIDAD ANTES DE IMPUESTOS`,.005)
t2<-quantile(estad1$`UTILIDAD ANTES DE IMPUESTOS`,.995)

estad3<-subset(estad2, estad2$`UTILIDAD ANTES DE IMPUESTOS`>t1 & estad2$`UTILIDAD ANTES DE IMPUESTOS`<t2)

### Apesar del corte el histograma aún no se puede ver correctamente
## histograma
hist(estad3$`41 INGRESOS OPERACIONALES `)
## boxplot
boxplot(estad3$`UTILIDAD ANTES DE IMPUESTOS`)

## se revisan esos datos con la aplicación del logaritmo en base 10
## histograma
hist(log10(estad3$`41 INGRESOS OPERACIONALES `))
## boxplot
boxplot(log10(estad3$`41 INGRESOS OPERACIONALES `))


### Se revisa que el cero sea realmente cero y los negativos existan
estad3$lognet<-ifelse(estad3$`59 GANANCIAS Y PERDIDAS`<0,-1*log10(abs(1+estad3$`59 GANANCIAS Y PERDIDAS`)),log10(abs(1+estad3$`59 GANANCIAS Y PERDIDAS`)))
hist(estad3$lognet)


##### Creación del Net Profit

estad3$netmargin<-estad3$`59 GANANCIAS Y PERDIDAS`/estad3$`41 INGRESOS OPERACIONALES `
## Histograma
hist(estad3$netmargin)
## Descriptivos
describe(estad3$netmargin)
## Resumen
summary(estad3$netmargin)
## Cuantiles
quantile(estad3$netmargin,c(.005,.01,.99,.995))

### Se realiza un corte en los datos 
t3<-quantile(estad3$netmargin,.005)
t4<-quantile(estad3$netmargin,.995)
estad3a<-subset(estad3, estad3$netmargin>t3 & estad3$netmargin<t4)
## Resumen
summary(estad3a$netmargin)
## Histograma
hist(estad3a$netmargin)
## Descriptivos
describe(estad3a$netmargin)
## Boxplot
boxplot(estad3a$netmargin)


###### Creación del Revenue Growth Rate
estad3a$rgr<-(estad3a$`59 GANANCIAS Y PERDIDAS`- estad3a$`37 RESULTADOS DE EJERCICIOS ANTERIORES`)/estad3a$`41 INGRESOS OPERACIONALES `
## Resumen
summary(estad3a$rgr)
## Descriptivos
describe(estad3a$rgr)
## Histograma
hist(estad3a$rgr)
## Cuantiles
quantile(estad3a$rgr,c(.005,.01,.99,.995))


###### Creación del Cash Conversion Cilce CCC
## Creación de una variable que contenga la primera letra del código de CIIU
estad3a$industria<-substr(estad3a$CIIU2,1,1)
table(estad3a$industria)

## Subconjunto que estamos revisando
estad4<-subset(estad3a, estad3a$industria=="C"|
                 estad3a$industria=="G")
table(estad4$industria)
## Resumen
summary(estad4$`14 SUBTOTAL INVENTARIOS (CP)`)

#primero lo hacemos rotación
estad4$rotacion<-ifelse(estad4$`14 SUBTOTAL INVENTARIOS (CP)`<12,0,(estad4$`41 INGRESOS OPERACIONALES `-estad4$`UTILIDAD BRUTA`)/estad4$`14 SUBTOTAL INVENTARIOS (CP)`)
#luego obtenemos el CCC
estad4$ccc<-ifelse(estad4$rotacion==0,0,365/estad4$rotacion)
summary(estad4$ccc)
hist(estad4$ccc)
describe(estad4$ccc)
quantile(estad4$ccc,c(.005,.01,.99,.995))


# ¿qué relación hay entre la utilidad bruta y la neta?
estad3a$loggross<-ifelse(estad3a$`UTILIDAD BRUTA`<0,-1*log10(abs(1+estad3a$`UTILIDAD BRUTA`)),log10(abs(1+estad3a$`UTILIDAD BRUTA`)))
## Grafico
plot(estad3a$loggross, estad3a$lognet)
## Correlación
cor(estad3a$`UTILIDAD BRUTA`,estad3a$`UTILIDAD ANTES DE IMPUESTOS`)
cor(estad3a$loggross, estad3a$lognet)

# El tipo de industria marca diferencias en la utilidad?

## Boxplor
boxplot(estad3a$lognet~estad3a$industria, data=estad3a)
table(estad3a$industria)

